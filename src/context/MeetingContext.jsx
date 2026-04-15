import { createContext, useContext, useState, useCallback } from 'react';
import PropTypes from 'prop-types';

const MeetingContext = createContext(undefined);

/**
 * Meeting Context Provider
 * Manages global meeting state across the application
 */
export const MeetingProvider = ({ children }) => {
  const [meetingId, setMeetingId] = useState(null);
  const [zoomMeetingNumber, setZoomMeetingNumber] = useState(null);
  const [meetingTopic, setMeetingTopic] = useState('');
  const [meetingPassword, setMeetingPassword] = useState('');
  const [userName, setUserName] = useState('');
  const [role, setRole] = useState(0); // 0: Participant, 1: Host
  const [joined, setJoined] = useState(false);
  const [participants, setParticipants] = useState([]);
  const [stats, setStats] = useState([]);

  /**
   * Initialize meeting data
   */
  const initializeMeeting = useCallback((data) => {
    setMeetingId(data.meetingId);
    setZoomMeetingNumber(data.zoomMeetingNumber);
    setMeetingTopic(data.meetingTopic || '');
    setMeetingPassword(data.meetingPassword || '');
    setUserName(data.userName || '');
    setRole(data.role || 0);
  }, []);

  /**
   * Update participants list
   */
  const updateParticipants = useCallback((newParticipants) => {
    setParticipants(newParticipants);
  }, []);

  /**
   * Update stats
   */
  const updateStats = useCallback((newStats) => {
    setStats((prevStats) => {
      const existingIndex = prevStats.findIndex(
        (s) => s.question_id === newStats.question_id
      );
      
      if (existingIndex >= 0) {
        // Update existing stats
        const updated = [...prevStats];
        updated[existingIndex] = newStats;
        return updated;
      } else {
        // Add new stats
        return [...prevStats, newStats];
      }
    });
  }, []);

  /**
   * Clear all stats
   */
  const clearStats = useCallback(() => {
    setStats([]);
  }, []);

  /**
   * Leave meeting
   */
  const leaveMeeting = useCallback(() => {
    setJoined(false);
    setMeetingId(null);
    setZoomMeetingNumber(null);
    setMeetingTopic('');
    setMeetingPassword('');
    setParticipants([]);
    clearStats();
  }, [clearStats]);

  const value = {
    // State
    meetingId,
    zoomMeetingNumber,
    meetingTopic,
    meetingPassword,
    userName,
    role,
    joined,
    participants,
    stats,
    
    // Actions
    setMeetingId,
    setZoomMeetingNumber,
    setMeetingTopic,
    setMeetingPassword,
    setUserName,
    setRole,
    setJoined,
    initializeMeeting,
    updateParticipants,
    updateStats,
    clearStats,
    leaveMeeting,
  };

  return (
    <MeetingContext.Provider value={value}>
      {children}
    </MeetingContext.Provider>
  );
};

MeetingProvider.propTypes = {
  children: PropTypes.node.isRequired,
};

/**
 * Custom hook to use Meeting Context
 * @returns {object} Meeting context value
 */
export const useMeetingContext = () => {
  const context = useContext(MeetingContext);
  
  if (context === undefined) {
    throw new Error('useMeetingContext must be used within a MeetingProvider');
  }
  
  return context;
};

export default MeetingContext;
