import { io as createSocketClient } from 'socket.io-client';

export const P2P_EVENTS = {
  REQUEST_CHAIN: 'p2p:request-chain',
  RECEIVE_CHAIN: 'p2p:receive-chain',
  NEW_TRANSACTION: 'p2p:new-transaction',
  NEW_BLOCK: 'p2p:new-block'
};

class P2PNetwork {
  constructor({ blockchain, nodeUrl, onStateChange }) {
    this.blockchain = blockchain;
    this.nodeUrl = nodeUrl;
    this.onStateChange = onStateChange || (() => {});
    // URL-keyed peers map is kept for peer management endpoints and dial dedupe.
    this.peers = new Map();
    // Unified socket registry (inbound + outbound) is the broadcast source of truth.
    this.connectedSockets = new Map();
  }

  getPeers() {
    return Array.from(this.peers.keys());
  }

  connectToConfiguredPeers(rawPeers = []) {
    const peerList = rawPeers
      .flatMap((entry) => String(entry).split(','))
      .map((entry) => entry.trim())
      .filter(Boolean);

    peerList.forEach((peerUrl) => this.connectToPeer(peerUrl));
  }

  getP2PConnectionUrl(peerUrl) {
    const normalized = String(peerUrl).replace(/\/$/, '');
    return normalized.endsWith('/p2p') ? normalized : `${normalized}/p2p`;
  }

  connectToPeer(peerUrl) {
    if (!peerUrl) return;
    if (this.nodeUrl && peerUrl === this.nodeUrl) return;
    if (this.peers.has(peerUrl)) return;

    // Outbound dials always target the /p2p namespace on the remote node.
    const socket = createSocketClient(this.getP2PConnectionUrl(peerUrl), {
      transports: ['websocket'],
      reconnection: true
    });

    this.peers.set(peerUrl, socket);
    this.registerSocketConnection(socket);

    socket.on('connect', () => {
      this.registerSocketConnection(socket);
      // Educational note:
      // When we connect to a new peer, immediately request its chain so this node
      // can resolve conflicts (longest valid chain wins) as soon as possible.
      socket.emit(P2P_EVENTS.REQUEST_CHAIN);
    });

    socket.on('disconnect', () => {
      this.unregisterSocketConnection(socket);
      // Keep the URL map entry so auto-reconnect can continue and /peers still reflects configured peers.
    });

    socket.on('connect_error', (error) => {
      console.error(`Peer connection error (${peerUrl}):`, error.message);
    });

    socket.on(P2P_EVENTS.REQUEST_CHAIN, () => {
      // Peer asked for our current chain snapshot.
      socket.emit(P2P_EVENTS.RECEIVE_CHAIN, this.blockchain.chain);
    });

    socket.on(P2P_EVENTS.RECEIVE_CHAIN, (incomingChain) => {
      const replaced = this.blockchain.replaceChainIfValid(incomingChain);
      if (replaced) {
        this.onStateChange({ type: 'chain:replaced', payload: this.blockchain.chain });
      }
    });

    socket.on(P2P_EVENTS.NEW_TRANSACTION, (incomingTransaction) => {
      try {
        this.blockchain.addTransaction(incomingTransaction);
        this.onStateChange({ type: 'transaction:received', payload: incomingTransaction });

        // Message flow:
        // 1) Transaction comes from one peer.
        // 2) We validate and add it locally.
        // 3) We relay to other peers (except origin) to propagate across the network.
        this.broadcastTransaction(incomingTransaction, socket.id);
      } catch (error) {
        // Invalid/duplicate tx is ignored on this node.
      }
    });

    socket.on(P2P_EVENTS.NEW_BLOCK, (incomingBlock) => {
      try {
        this.blockchain.acceptIncomingBlock(incomingBlock);
        this.onStateChange({ type: 'block:received', payload: incomingBlock });

        // Message flow:
        // 1) New block received from peer.
        // 2) Validate against local chain rules.
        // 3) If accepted, relay to remaining peers so all nodes converge.
        this.broadcastBlock(incomingBlock, socket.id);
      } catch (error) {
        // If block does not connect, ask for full chain to resolve fork/height mismatch.
        socket.emit(P2P_EVENTS.REQUEST_CHAIN);
      }
    });

    return socket;
  }

  registerInboundSocket(socket) {
    if (!socket) return;
    this.registerSocketConnection(socket);

    socket.on('disconnect', () => {
      this.unregisterSocketConnection(socket);
    });

    socket.on(P2P_EVENTS.REQUEST_CHAIN, () => {
      socket.emit(P2P_EVENTS.RECEIVE_CHAIN, this.blockchain.chain);
    });

    socket.on(P2P_EVENTS.RECEIVE_CHAIN, (incomingChain) => {
      const replaced = this.blockchain.replaceChainIfValid(incomingChain);
      if (replaced) {
        this.onStateChange({ type: 'chain:replaced', payload: this.blockchain.chain });
      }
    });

    socket.on(P2P_EVENTS.NEW_TRANSACTION, (incomingTransaction) => {
      try {
        this.blockchain.addTransaction(incomingTransaction);
        this.onStateChange({ type: 'transaction:received', payload: incomingTransaction });
        this.broadcastTransaction(incomingTransaction, socket.id);
      } catch (error) {
        // Ignore invalid/duplicate tx.
      }
    });

    socket.on(P2P_EVENTS.NEW_BLOCK, (incomingBlock) => {
      try {
        this.blockchain.acceptIncomingBlock(incomingBlock);
        this.onStateChange({ type: 'block:received', payload: incomingBlock });
        this.broadcastBlock(incomingBlock, socket.id);
      } catch (error) {
        socket.emit(P2P_EVENTS.REQUEST_CHAIN);
      }
    });
  }

  registerSocketConnection(socket) {
    if (!socket) return;
    if (!socket.id) return;
    this.connectedSockets.set(socket.id, socket);
  }

  unregisterSocketConnection(socket) {
    if (!socket) return;
    if (!socket.id) return;
    this.connectedSockets.delete(socket.id);
  }

  broadcastTransaction(transaction, originSocketId) {
    // Relay must include both inbound and outbound links so a hub can bridge
    // messages between leaf nodes that only connect to the hub.
    this.connectedSockets.forEach((socket, socketId) => {
      if (originSocketId && socketId === originSocketId) return;
      socket.emit(P2P_EVENTS.NEW_TRANSACTION, transaction);
    });
  }

  broadcastBlock(block, originSocketId) {
    this.connectedSockets.forEach((socket, socketId) => {
      if (originSocketId && socketId === originSocketId) return;
      socket.emit(P2P_EVENTS.NEW_BLOCK, block);
    });
  }

  requestChainsFromPeers() {
    this.connectedSockets.forEach((socket) => {
      socket.emit(P2P_EVENTS.REQUEST_CHAIN);
    });
  }
}

export default P2PNetwork;
