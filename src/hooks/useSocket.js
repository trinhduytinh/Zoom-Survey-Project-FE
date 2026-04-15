import { useEffect, useCallback, useRef } from 'react';
import socketService from '../services/socket';
import { SOCKET_EVENTS } from '../utils/constants';

/**
 * Custom hook for managing socket connection and events
 * @param {object} config - Socket configuration
 * @param {number} config.meetingId - Meeting ID to join
 * @param {string} config.userName - User name
 * @param {number} config.role - User role (0: Participant, 1: Host)
 * @param {object} handlers - Event handlers
 * @param {function} handlers.onSurveyReceived - Called when survey is received
 * @param {function} handlers.onStatsUpdate - Called when stats are updated
 * @param {function} handlers.onParticipantsUpdate - Called when participants list updates
 * @param {function} handlers.onError - Called when error occurs
 * @returns {object} Socket functions
 */
const useSocket = (config, handlers = {}) => {
  const { meetingId, userName, role } = config;
  const {
    onSurveyReceived,
    onStatsUpdate,
    onParticipantsUpdate,
    onError,
  } = handlers;

  const isConnectedRef = useRef(false);

  /**
   * Join meeting room
   */
  const joinMeeting = useCallback(() => {
    if (!meetingId || !userName) return;

    socketService.joinMeeting(meetingId, userName, role);
    isConnectedRef.current = true;
  }, [meetingId, userName, role]);

  /**
   * Start a survey (Host only)
   * @param {object} surveyData - Survey data to broadcast
   */
  const startSurvey = useCallback((surveyData) => {
    socketService.emit(SOCKET_EVENTS.HOST_START_SURVEY, surveyData);
  }, []);

  /**
   * Submit vote
   * @param {object} voteData - Vote data
   */
  const submitVote = useCallback((voteData) => {
    socketService.submitVote(voteData);
  }, []);

  /**
   * Request participants list
   */
  const requestParticipants = useCallback(() => {
    if (!meetingId) return;
    socketService.emit(SOCKET_EVENTS.REQUEST_PARTICIPANTS, { meeting_id: meetingId });
  }, [meetingId]);

  /**
   * Setup socket event listeners
   */
  useEffect(() => {
    // Receive survey
    if (onSurveyReceived) {
      socketService.on(SOCKET_EVENTS.RECEIVE_SURVEY, onSurveyReceived);
    }

    // Update stats
    if (onStatsUpdate) {
      socketService.on(SOCKET_EVENTS.UPDATE_STATS, onStatsUpdate);
    }

    // Participants update
    if (onParticipantsUpdate) {
      socketService.on(SOCKET_EVENTS.PARTICIPANTS_UPDATE, onParticipantsUpdate);
    }

    // Error handling
    if (onError) {
      socketService.on(SOCKET_EVENTS.ERROR, onError);
    }

    // Cleanup listeners on unmount
    return () => {
      if (onSurveyReceived) {
        socketService.off(SOCKET_EVENTS.RECEIVE_SURVEY, onSurveyReceived);
      }
      if (onStatsUpdate) {
        socketService.off(SOCKET_EVENTS.UPDATE_STATS, onStatsUpdate);
      }
      if (onParticipantsUpdate) {
        socketService.off(SOCKET_EVENTS.PARTICIPANTS_UPDATE, onParticipantsUpdate);
      }
      if (onError) {
        socketService.off(SOCKET_EVENTS.ERROR, onError);
      }
    };
  }, [onSurveyReceived, onStatsUpdate, onParticipantsUpdate, onError]);

  /**
   * Auto-join meeting when config is ready
   */
  useEffect(() => {
    if (meetingId && userName && !isConnectedRef.current) {
      joinMeeting();
    }
  }, [meetingId, userName, joinMeeting]);

  return {
    joinMeeting,
    startSurvey,
    submitVote,
    requestParticipants,
  };
};

export default useSocket;
