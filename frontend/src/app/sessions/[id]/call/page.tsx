'use client';

import { useState, useEffect, useRef } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { 
  Video, 
  VideoOff, 
  Mic, 
  MicOff, 
  Phone, 
  PhoneOff, 
  MessageSquare,
  Settings,
  Users,
  Zap,
  Maximize,
  Minimize
} from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import axios from 'axios';
import toast from 'react-hot-toast';
import io, { Socket } from 'socket.io-client';
import SimplePeer from 'simple-peer';

interface Session {
  id: string;
  skill: {
    name: string;
  };
  teacher: {
    name: string;
    avatar?: string;
  };
  student: {
    name: string;
    avatar?: string;
  };
  startTime: string;
  endTime: string;
  status: string;
}

export default function VideoCallPage() {
  const params = useParams();
  const router = useRouter();
  const { user } = useAuth();
  const sessionId = params.id as string;

  // State
  const [session, setSession] = useState<Session | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isConnected, setIsConnected] = useState(false);
  const [isVideoEnabled, setIsVideoEnabled] = useState(true);
  const [isAudioEnabled, setIsAudioEnabled] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showChat, setShowChat] = useState(false);
  const [messages, setMessages] = useState<Array<{ sender: string; message: string; timestamp: Date }>>([]);
  const [newMessage, setNewMessage] = useState('');
  const [callDuration, setCallDuration] = useState(0);

  // Refs
  const localVideoRef = useRef<HTMLVideoElement>(null);
  const remoteVideoRef = useRef<HTMLVideoElement>(null);
  const localStreamRef = useRef<MediaStream | undefined>(undefined);
  const peerRef = useRef<SimplePeer.Instance | null>(null);
  const socketRef = useRef<Socket | null>(null);
  const durationIntervalRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    fetchSession();
    return () => {
      cleanup();
    };
  }, [sessionId]);

  useEffect(() => {
    if (session && isConnected) {
      startCallTimer();
    }
    return () => {
      if (durationIntervalRef.current) {
        clearInterval(durationIntervalRef.current);
      }
    };
  }, [session, isConnected]);

  const fetchSession = async () => {
    try {
      const response = await axios.get(`${process.env.NEXT_PUBLIC_API_URL}/sessions/${sessionId}`);
      setSession(response.data.session);
      
      // Start the session if it's scheduled
      if (response.data.session.status === 'SCHEDULED') {
        await axios.post(`${process.env.NEXT_PUBLIC_API_URL}/sessions/${sessionId}/start`);
      }
      
      initializeWebRTC();
    } catch (error) {
      console.error('Failed to fetch session:', error);
      toast.error('Failed to load session');
      router.push('/sessions');
    } finally {
      setIsLoading(false);
    }
  };

  const initializeWebRTC = async () => {
    try {
      // Get user media
      const stream = await navigator.mediaDevices.getUserMedia({
        video: true,
        audio: true
      });
      
      localStreamRef.current = stream;
      if (localVideoRef.current) {
        localVideoRef.current.srcObject = stream;
      }

      // Connect to signaling server
      const socket = io(process.env.NEXT_PUBLIC_SIGNALING_URL || 'http://localhost:8000', {
        auth: {
          token: localStorage.getItem('token')
        }
      });

      socketRef.current = socket;

      // Join session room
      socket.emit('join-session', { sessionId });

      // Handle signaling events
      socket.on('user-joined', handleUserJoined);
      socket.on('offer', handleOffer);
      socket.on('answer', handleAnswer);
      socket.on('ice-candidate', handleIceCandidate);
      socket.on('user-left', handleUserLeft);
      socket.on('chat-message', handleChatMessage);

      setIsConnected(true);
    } catch (error) {
      console.error('Failed to initialize WebRTC:', error);
      toast.error('Failed to access camera/microphone');
    }
  };

  const handleUserJoined = (data: { userId: string }) => {
    console.log('User joined:', data.userId);
    
    // Create peer connection
    const peer = new SimplePeer({
      initiator: true,
      trickle: false,
      stream: localStreamRef.current
    });

    peerRef.current = peer;

    peer.on('signal', (data) => {
      socketRef.current?.emit('offer', { sessionId, offer: data });
    });

    peer.on('stream', (stream) => {
      if (remoteVideoRef.current) {
        remoteVideoRef.current.srcObject = stream;
      }
    });

    peer.on('error', (err) => {
      console.error('Peer error:', err);
      toast.error('Connection error');
    });
  };

  const handleOffer = async (data: { offer: any }) => {
    console.log('Received offer');
    
    const peer = new SimplePeer({
      initiator: false,
      trickle: false,
      stream: localStreamRef.current
    });

    peerRef.current = peer;

    peer.signal(data.offer);

    peer.on('signal', (signalData) => {
      socketRef.current?.emit('answer', { sessionId, answer: signalData });
    });

    peer.on('stream', (stream) => {
      if (remoteVideoRef.current) {
        remoteVideoRef.current.srcObject = stream;
      }
    });

    peer.on('error', (err) => {
      console.error('Peer error:', err);
      toast.error('Connection error');
    });
  };

  const handleAnswer = (data: { answer: any }) => {
    console.log('Received answer');
    peerRef.current?.signal(data.answer);
  };

  const handleIceCandidate = (data: { candidate: any }) => {
    console.log('Received ICE candidate');
    peerRef.current?.signal(data.candidate);
  };

  const handleUserLeft = () => {
    console.log('User left');
    toast('Other participant left the call');
    if (remoteVideoRef.current) {
      remoteVideoRef.current.srcObject = null;
    }
  };

  const handleChatMessage = (data: { sender: string; message: string }) => {
    setMessages(prev => [...prev, {
      sender: data.sender,
      message: data.message,
      timestamp: new Date()
    }]);
  };

  const startCallTimer = () => {
    durationIntervalRef.current = setInterval(() => {
      setCallDuration(prev => prev + 1);
    }, 1000);
  };

  const cleanup = () => {
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach(track => track.stop());
    }
    if (peerRef.current) {
      peerRef.current.destroy();
    }
    if (socketRef.current) {
      socketRef.current.disconnect();
    }
    if (durationIntervalRef.current) {
      clearInterval(durationIntervalRef.current);
    }
  };

  const toggleVideo = () => {
    if (localStreamRef.current) {
      const videoTrack = localStreamRef.current.getVideoTracks()[0];
      if (videoTrack) {
        videoTrack.enabled = !videoTrack.enabled;
        setIsVideoEnabled(videoTrack.enabled);
      }
    }
  };

  const toggleAudio = () => {
    if (localStreamRef.current) {
      const audioTrack = localStreamRef.current.getAudioTracks()[0];
      if (audioTrack) {
        audioTrack.enabled = !audioTrack.enabled;
        setIsAudioEnabled(audioTrack.enabled);
      }
    }
  };

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen();
      setIsFullscreen(true);
    } else {
      document.exitFullscreen();
      setIsFullscreen(false);
    }
  };

  const sendMessage = () => {
    if (newMessage.trim() && socketRef.current) {
      socketRef.current.emit('chat-message', {
        sessionId,
        message: newMessage
      });
      setNewMessage('');
    }
  };

  const endCall = async () => {
    if (confirm('Are you sure you want to end the call?')) {
      try {
        await axios.post(`${process.env.NEXT_PUBLIC_API_URL}/sessions/${sessionId}/complete`);
        cleanup();
        toast.success('Session completed');
        router.push('/sessions');
      } catch (error) {
        console.error('Failed to end session:', error);
        toast.error('Failed to end session');
      }
    }
  };

  const formatDuration = (seconds: number) => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-white"></div>
      </div>
    );
  }

  if (!session) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center">
        <div className="text-white">Session not found</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-900 relative">
      {/* Header */}
      <div className="absolute top-0 left-0 right-0 z-10 bg-black bg-opacity-50 text-white p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <Zap className="h-6 w-6 text-blue-400" />
            <div>
              <h1 className="font-semibold">{session.skill.name}</h1>
              <p className="text-sm text-gray-300">
                with {session.teacher.name}
              </p>
            </div>
          </div>
          <div className="flex items-center space-x-4">
            <div className="text-sm">
              {formatDuration(callDuration)}
            </div>
            <div className={`w-3 h-3 rounded-full ${isConnected ? 'bg-green-500' : 'bg-red-500'}`}></div>
          </div>
        </div>
      </div>

      {/* Video Container */}
      <div className="relative h-screen">
        {/* Remote Video */}
        <video
          ref={remoteVideoRef}
          autoPlay
          playsInline
          className="w-full h-full object-cover"
        />
        
        {/* Local Video */}
        <div className="absolute top-20 right-4 w-48 h-36 bg-gray-800 rounded-lg overflow-hidden">
          <video
            ref={localVideoRef}
            autoPlay
            playsInline
            muted
            className="w-full h-full object-cover"
          />
          {!isVideoEnabled && (
            <div className="absolute inset-0 bg-gray-800 flex items-center justify-center">
              <VideoOff className="h-8 w-8 text-gray-400" />
            </div>
          )}
        </div>

        {/* Chat Panel */}
        {showChat && (
          <motion.div
            initial={{ x: 300 }}
            animate={{ x: 0 }}
            className="absolute top-20 right-4 w-80 h-96 bg-white rounded-lg shadow-lg flex flex-col"
          >
            <div className="p-4 border-b border-gray-200">
              <h3 className="font-semibold text-gray-900">Chat</h3>
            </div>
            <div className="flex-1 p-4 overflow-y-auto space-y-2">
              {messages.map((msg, index) => (
                <div key={index} className="text-sm">
                  <span className="font-medium text-blue-600">{msg.sender}:</span>
                  <span className="ml-2 text-gray-700">{msg.message}</span>
                </div>
              ))}
            </div>
            <div className="p-4 border-t border-gray-200">
              <div className="flex space-x-2">
                <input
                  type="text"
                  value={newMessage}
                  onChange={(e) => setNewMessage(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && sendMessage()}
                  placeholder="Type a message..."
                  className="flex-1 input text-sm"
                />
                <button
                  onClick={sendMessage}
                  className="btn-primary text-sm px-3"
                >
                  Send
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </div>

      {/* Controls */}
      <div className="absolute bottom-0 left-0 right-0 bg-black bg-opacity-50 p-6">
        <div className="flex items-center justify-center space-x-4">
          <button
            onClick={toggleAudio}
            className={`p-4 rounded-full ${isAudioEnabled ? 'bg-gray-700 hover:bg-gray-600' : 'bg-red-600 hover:bg-red-700'}`}
          >
            {isAudioEnabled ? (
              <Mic className="h-6 w-6 text-white" />
            ) : (
              <MicOff className="h-6 w-6 text-white" />
            )}
          </button>

          <button
            onClick={toggleVideo}
            className={`p-4 rounded-full ${isVideoEnabled ? 'bg-gray-700 hover:bg-gray-600' : 'bg-red-600 hover:bg-red-700'}`}
          >
            {isVideoEnabled ? (
              <Video className="h-6 w-6 text-white" />
            ) : (
              <VideoOff className="h-6 w-6 text-white" />
            )}
          </button>

          <button
            onClick={() => setShowChat(!showChat)}
            className="p-4 rounded-full bg-gray-700 hover:bg-gray-600"
          >
            <MessageSquare className="h-6 w-6 text-white" />
          </button>

          <button
            onClick={toggleFullscreen}
            className="p-4 rounded-full bg-gray-700 hover:bg-gray-600"
          >
            {isFullscreen ? (
              <Minimize className="h-6 w-6 text-white" />
            ) : (
              <Maximize className="h-6 w-6 text-white" />
            )}
          </button>

          <button
            onClick={endCall}
            className="p-4 rounded-full bg-red-600 hover:bg-red-700"
          >
            <PhoneOff className="h-6 w-6 text-white" />
          </button>
        </div>
      </div>
    </div>
  );
}
