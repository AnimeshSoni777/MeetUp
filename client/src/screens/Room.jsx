import React, { useEffect, useCallback, useState } from "react";
import ReactPlayer from 'react-player';
import peer from "../service/peer";
import { useSocket } from "../context/SocketProvider";
import { useNavigate } from 'react-router-dom';
import './Room.css'; 


const RoomPage = () => {
    const navigate = useNavigate();
    const socket = useSocket();
    const [remoteSocketId, setRemoteSocketId] = useState(null);
    const [myStream, setMyStream] = useState();
    const [remoteStream, setremoteStream] = useState();
    const [isEndingCall, setIsEndingCall] = useState(false); // New state for UI feedback

    // User joined handler
    const handleUserJoined = useCallback(({ email, id }) => {
        console.log(`Email ${email} joined room`);
        setRemoteSocketId(id);
    }, []);

    // Initiate call
    const handleCallUser = useCallback(async () => {
        try {
            const stream = await navigator.mediaDevices.getUserMedia({
                audio: true,
                video: true,
            });
            const offer = await peer.getOffer();
            socket.emit("user:call", { to: remoteSocketId, offer });
            setMyStream(stream);
        } catch (error) {
            console.error("Failed to initiate call:", error);
        }
    }, [remoteSocketId, socket]);

    // Handle incoming call
    const handleIncomingCall = useCallback(async ({ from, offer }) => {
        try {
            setRemoteSocketId(from);
            const stream = await navigator.mediaDevices.getUserMedia({
                audio: true,
                video: true,
            });
            setMyStream(stream);

            const ans = await peer.getAnswer(offer);
            socket.emit('call:accepted', { to: from, ans });
        } catch (error) {
            console.error("Failed to handle incoming call:", error);
        }
    }, [socket]);

    // Send media streams
    const sendStreams = useCallback(() => {
        if (myStream) {
            myStream.getTracks().forEach(track => {
                peer.peer.addTrack(track, myStream);
            });
        }
    }, [myStream]);

    // Call accepted handler
    const handleCallAccepted = useCallback(({ ans }) => {
        peer.setLocalDescription(ans);
        console.log("Call Accepted!");
        sendStreams();
    }, [sendStreams]);

    // Negotiation needed handlers
    const handleNegoNeeded = useCallback(async () => {
        const offer = await peer.getOffer();
        socket.emit('peer:nego:needed', { offer, to: remoteSocketId });
    }, [remoteSocketId, socket]);

    useEffect(() => {
        const negotiationHandler = () => handleNegoNeeded();
        peer.peer.addEventListener('negotiationneeded', negotiationHandler);
        return () => {
            peer.peer.removeEventListener('negotiationneeded', negotiationHandler);
        };
    }, [handleNegoNeeded]);

    // ICE Candidate handlers
    const handleNegoNeedIncoming = useCallback(async ({ from, offer }) => {
        const ans = await peer.getAnswer(offer);
        socket.emit("peer:nego:done", { to: from, ans });
    }, [socket]);

    const handleNegoNeedFinal = useCallback(async ({ ans }) => {
        await peer.setLocalDescription(ans);
    }, []);

    // Handle end call - Fixed version
    // In handleEndCall function (updated version)
    const handleEndCall = useCallback(() => {
        try {
            // 1. Force stop all media streams
            myStream?.getTracks().forEach(track => track.stop());
            remoteStream?.getTracks().forEach(track => track.stop());

            // 2. Reset peer connection completely
            if (peer.peer) {
                peer.peer.close();
                peer.peer = null;
            }

            // 3. Clear all states immediately
            setMyStream(null);
            setremoteStream(null);
            setRemoteSocketId(null);

            // 4. Force hard navigation to homepage
            window.location.href = '/'; // Full page reload instead of SPA navigation

        } catch (error) {
            console.error('Error ending call:', error);
            window.location.href = '/'; // Fallback hard refresh
        }
    }, [myStream, remoteStream, navigate]);

    // Remote stream handler
    useEffect(() => {
        const trackHandler = (ev) => {
            if (ev.streams?.length) {
                setremoteStream(ev.streams[0]);
            }
        };

        peer.peer.addEventListener('track', trackHandler);
        return () => {
            peer.peer.removeEventListener('track', trackHandler);
        };
    }, []);

    // Socket event listeners
    useEffect(() => {
        const socketHandlers = {
            "user:joined": handleUserJoined,
            "incoming:call": handleIncomingCall,
            "call:accepted": handleCallAccepted,
            "peer:nego:needed": handleNegoNeedIncoming,
            "peer:nego:final": handleNegoNeedFinal,
            "call:ended": () => handleEndCall() // Handle remote call termination
        };

        Object.entries(socketHandlers).forEach(([event, handler]) => {
            socket.on(event, handler);
        });

        return () => {
            Object.entries(socketHandlers).forEach(([event, handler]) => {
                socket.off(event, handler);
            });
        };
    }, [socket, handleUserJoined, handleIncomingCall, handleCallAccepted,
        handleNegoNeedIncoming, handleNegoNeedFinal, handleEndCall]);

    return (
        <div className="room-body">
            {isEndingCall && (
                <div className="call-ending-overlay">
                    Redirecting to homepage...
                </div>
            )}

<div className="room-page">
        <h1 className="room-title">Video Call Room</h1>
        <p className="status-text">{remoteSocketId ? 'Connected' : 'Waiting...'}</p>

        <div className="video-grid">
            {/* Remote Stream */}
            {remoteStream && (
                <div className="video-item remote-video">
                    <ReactPlayer
                        playing
                        url={remoteStream}
                        width="100%"
                        height="100%"
                        className="video-player"
                    />
                    <div className="video-label">Remote Participant</div>
                </div>
            )}

            {/* Local Stream */}
            {myStream && (
                <div className="video-item local-video">
                    <ReactPlayer
                        playing
                        muted
                        url={myStream}
                        width="100%"
                        height="100%"
                        className="video-player"
                    />
                    <div className="video-label">You</div>
                </div>
            )}
        </div>

        <div className="controls-container">
            <button className="control-btn end" onClick={handleEndCall}>
                <span className="material-icons ">call_end</span>
            </button>
            {myStream && (
                <button className="control-btn" onClick={sendStreams}>
                    <span className="material-icons">screen_share</span>
                </button>
            )}
            {remoteSocketId && !myStream && (
                <button className="control-btn" onClick={handleCallUser}>
                    <span className="material-icons">video_call</span>
                </button>
            )}
        </div>
    </div>
</div>
    );
};

export default RoomPage;