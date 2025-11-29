import React, {useState, useCallback, useEffect} from 'react';
import {useNavigate} from 'react-router-dom';
import {useSocket} from '../context/SocketProvider';
import './lobby.css';


const LobbyScreen2 = () => {
    const [email, setEmail]  = useState("");
    const [room, setRoom]  = useState("");

    const socket = useSocket()
    const navigate = useNavigate() 

    const handleSubmitForm = useCallback((e) => {e.preventDefault();
        socket.emit('room:join', {email, room});
    }, 
    [email, room, socket]
);  

const handleJoinRoom = useCallback((data) => {
    const { room } = data;
    navigate(`/room/${room}`);
}, 
[navigate]
); 

    useEffect(() => {
        socket.on('room:join',handleJoinRoom);
        return () => {
            socket.off('room:join', handleJoinRoom)
        } 
    } , [socket, handleJoinRoom]);

    return (
        <div className="lobby-body">
            <div className="lobby-container">
                <h1>Create New Room</h1>
                <form className="lobby-form" onSubmit={handleSubmitForm}>
                    <input
                        type="email"
                        id="email"
                        placeholder="Enter your email"
                        value={email}
                        onChange={e => setEmail(e.target.value)}
                    />
                    <input
                        type="text"
                        id="room"
                        placeholder="Enter room code"
                        value={room}
                        onChange={e => setRoom(e.target.value)}
                    />
                    <button type="submit">Create Room</button>
                </form>
            </div>
        </div>
    );
};

export default LobbyScreen2;