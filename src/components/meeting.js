// Reserve audio and video once. Switching sources never needs a second offer.
export function meeting(socket, show, preview, notice) {
  const peers = new Map(),
    local = { audio: null, video: null, screen: null };
  let closed = false;
  function current(kind) {
    return kind === "video" ? local.screen || local.video : local.audio;
  }
  function refresh() {
    if (closed) return;
    preview(new MediaStream(current("video") ? [current("video")] : []), {
      audio: !!local.audio,
      video: !!local.video,
      screen: !!local.screen,
    });
    socket.emit("media", {
      audio: !!local.audio,
      video: !!local.video,
      screen: !!local.screen,
    });
    for (const { pc } of peers.values()) {
      for (const t of pc.getTransceivers()) {
        t.sender
          .replaceTrack(current(t.receiver.track.kind))
          .catch(() => notice("Could not switch the media source."));
      }
    }
  }
  async function toggle(kind) {
    if (local[kind]) {
      local[kind].stop();
      local[kind] = null;
      refresh();
      return;
    }
    const stream =
      kind === "screen"
        ? await navigator.mediaDevices.getDisplayMedia({
            video: true,
            audio: false,
          })
        : await navigator.mediaDevices.getUserMedia(
            kind === "audio"
              ? { audio: true }
              : { video: { width: { ideal: 640 }, height: { ideal: 360 } } },
          );
    const track = stream.getTracks()[0];
    if (closed) {
      track.stop();
      return;
    }
    if (kind === "screen" && local.video) {
      local.video.stop();
      local.video = null;
    }
    local[kind] = track;
    track.onended = () => {
      if (local[kind] === track) {
        local[kind] = null;
        refresh();
      }
    };
    refresh();
  }
  function peer(id) {
    if (peers.has(id)) return peers.get(id);
    const pc = new RTCPeerConnection({
      iceServers: [{ urls: "stun:stun.l.google.com:19302" }],
    });
    const p = { pc, stream: new MediaStream(), queue: [] };
    peers.set(id, p);
    pc.onicecandidate = (e) => {
      if (e.candidate)
        socket.emit("signal", { to: id, candidate: e.candidate.toJSON() });
    };
    pc.ontrack = (e) => {
      p.stream.addTrack(e.track);
      show(id, p.stream);
    };
    pc.onconnectionstatechange = () => {
      if (pc.connectionState === "failed")
        notice(
          "Direct call failed on this network. Chat and shared work are still available.",
        );
    };
    return p;
  }
  async function describe(id, p, offer) {
    const { pc } = p;
    if (offer)
      for (const kind of ["audio", "video"])
        pc.addTransceiver(kind, { direction: "sendrecv" });
    for (const t of pc.getTransceivers()) {
      t.direction = "sendrecv";
      await t.sender.replaceTrack(current(t.receiver.track.kind));
    }
    await pc.setLocalDescription(
      offer ? await pc.createOffer() : await pc.createAnswer(),
    );
    socket.emit("signal", {
      to: id,
      description: pc.localDescription.toJSON(),
    });
  }
  function failed() {
    if (!closed)
      notice("Video connection interrupted. Rejoin or continue using chat.");
  }
  socket.on("arrival", (id) => {
    if (window.RTCPeerConnection) describe(id, peer(id), true).catch(failed);
  });
  socket.on("signal", async ({ from, description, candidate }) => {
    if (!window.RTCPeerConnection) return;
    try {
      const p = peer(from);
      if (description) {
        await p.pc.setRemoteDescription(description);
        for (const ice of p.queue.splice(0)) await p.pc.addIceCandidate(ice);
        if (description.type === "offer") await describe(from, p, false);
      } else if (candidate) {
        if (!p.pc.remoteDescription) p.queue.push(candidate);
        else await p.pc.addIceCandidate(candidate);
      }
    } catch {
      failed();
    }
  });
  socket.on("departure", (id) => {
    peers.get(id)?.pc.close();
    peers.delete(id);
    show(id, null);
  });
  return {
    toggle,
    close() {
      closed = true;
      Object.values(local).forEach((t) => t?.stop());
      peers.forEach((p) => p.pc.close());
      peers.clear();
    },
  };
}
