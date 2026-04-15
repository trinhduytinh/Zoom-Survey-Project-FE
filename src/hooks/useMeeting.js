import { useState, useEffect, useCallback } from 'react';
import { message } from 'antd';
import { getMeetingSignature, getMeetingDetails } from '../services/api';
import { MESSAGES } from '../utils';

/**
 * Custom hook for managing meeting state and joining
 * @param {object} locationState - React Router location.state
 * @returns {object} Meeting state and functions
 */
const useMeeting = (locationState) => {
  const [loading, setLoading] = useState(false);
  const [joined, setJoined] = useState(false);
  const [role, setRole] = useState(0);
  const [meetingId, setMeetingId] = useState(null);
  const [zoomMeetingNumber, setZoomMeetingNumber] = useState(null);
  const [meetingTopic, setMeetingTopic] = useState('');
  const [meetingData, setMeetingData] = useState({
    userName: '',
    meetingNumber: '',
    password: '',
    signature: '',
    role: 0,
  });

  /**
   * Join meeting with provided details
   */
  const joinMeeting = useCallback(async (stateMeetingId, password, userName, userRole) => {
    try {
      setLoading(true);
      setRole(userRole || 0);
      setMeetingId(parseInt(stateMeetingId));

      // Fetch meeting details
      const meetingDetails = await getMeetingDetails(stateMeetingId);
      const zoomNumber = meetingDetails.data.meeting.zoom_meeting_id;
      const topic = meetingDetails.data.meeting.topic || 'Zoom Survey Meeting';
      
      setZoomMeetingNumber(zoomNumber);
      setMeetingTopic(topic);

      // Generate signature
      const signature = await getMeetingSignature(zoomNumber, userRole || 0);

      // Set meeting data
      setMeetingData({
        userName: userName || 'Host',
        meetingNumber: zoomNumber,
        password: password || '',
        signature,
        role: userRole || 0,
      });

      setJoined(true);
      message.success('Joined meeting successfully');
      return true;
    } catch (error) {
      message.error('Unable to join meeting. Please try again.');
      return false;
    } finally {
      setLoading(false);
    }
  }, []);

  /**
   * Auto join if location state exists
   */
  useEffect(() => {
    if (locationState) {
      const { meetingId: stateMeetingId, password, userName, role: stateRole } = locationState;
      if (stateMeetingId) {
        joinMeeting(stateMeetingId, password, userName, stateRole);
      }
    }
  }, [locationState, joinMeeting]);

  return {
    loading,
    joined,
    role,
    meetingId,
    zoomMeetingNumber,
    meetingTopic,
    meetingData,
    setJoined,
    joinMeeting,
  };
};

export default useMeeting;
