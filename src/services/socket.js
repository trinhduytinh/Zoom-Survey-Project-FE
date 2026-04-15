import { io } from 'socket.io-client';

/**
 * Socket Service - Singleton pattern để quản lý kết nối Socket.io
 * Đảm bảo chỉ có 1 kết nối socket duy nhất trong toàn bộ ứng dụng
 */
class SocketService {
  constructor() {
    this.socket = null;
    this.isConnected = false;
    this.apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:5000';
  }

  /**
   * Thiết lập kết nối socket
   * @returns {object} Socket instance
   */
  connect() {
    // Nếu đã kết nối, trả về socket hiện tại
    if (this.socket && this.isConnected) {
      console.log('Socket already connected');
      return this.socket;
    }

    // Tạo kết nối mới
    this.socket = io(this.apiUrl, {
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionDelay: 1000,
      reconnectionAttempts: 5,
      reconnectionDelayMax: 5000,
    });

    // Xử lý sự kiện kết nối
    this.socket.on('connect', () => {
      this.isConnected = true;
      console.log('Socket connected:', this.socket.id);
    });

    // Xử lý sự kiện ngắt kết nối
    this.socket.on('disconnect', (reason) => {
      this.isConnected = false;
      console.log('Socket disconnected:', reason);
    });

    // Xử lý lỗi kết nối
    this.socket.on('connect_error', (error) => {
      console.error('Socket connection error:', error);
      this.isConnected = false;
    });

    // Xử lý sự kiện lỗi từ server
    this.socket.on('error', (error) => {
      console.error('Socket error:', error);
    });

    return this.socket;
  }

  /**
   * Tham gia vào meeting room
   * @param {string|number} meetingId - ID của meeting
   * @param {string} userName - Tên người dùng
   * @param {number} role - Vai trò (0: User, 1: Host)
   */
  joinMeeting(meetingId, userName = null, role = 0) {
    if (!this.socket) {
      console.warn('[Socket] Socket not initialized. Connecting first...');
      this.connect();
    }

    // Đợi socket connect nếu chưa connect
    if (!this.isConnected && this.socket) {
      this.socket.once('connect', () => {
        console.log('[Socket] Socket connected, now joining meeting:', meetingId);
        this.socket.emit('join_meeting', { 
          meeting_id: meetingId,
          user_name: userName,
          role: role
        });
        console.log('[Socket] Joined meeting:', meetingId, 'as', userName || 'User', 'role:', role);
      });
    } else if (this.socket) {
      this.socket.emit('join_meeting', { 
        meeting_id: meetingId,
        user_name: userName,
        role: role
      });
      console.log('[Socket] Joined meeting:', meetingId, 'as', userName || 'User', 'role:', role);
    }
  }

  /**
   * Lắng nghe event receive_survey (khi host bắt đầu survey)
   * @param {function} callback - Hàm callback nhận data: { question_id, text, options, image_url }
   */
  onReceiveSurvey(callback) {
    // Nếu socket chưa connect, đợi connect xong rồi setup listener
    if (!this.socket) {
      console.warn('[Socket] Socket not initialized. Connecting first...');
      this.connect();
    }

    // Setup listener ngay cả khi chưa connect (sẽ được trigger khi connect)
    if (this.socket) {
      // Remove old listener nếu có
      this.socket.off('receive_survey');
      
      this.socket.on('receive_survey', (data) => {
        console.log('[Socket] Received survey event:', data);
        callback(data);
      });
    } else {
      // Nếu vẫn chưa có socket, đợi một chút rồi thử lại
      setTimeout(() => {
        if (this.socket) {
          this.socket.off('receive_survey');
          this.socket.on('receive_survey', (data) => {
            console.log('[Socket] Received survey event:', data);
            callback(data);
          });
        }
      }, 1000);
    }
  }

  /**
   * Lắng nghe event participants_update (khi có người join/leave)
   * @param {function} callback - Hàm callback nhận data: { meeting_id, participants: [{ id, name, role, joined_at, isHost }] }
   */
  onParticipantsUpdate(callback) {
    if (!callback || typeof callback !== 'function') {
      console.error('[Socket] Invalid callback for onParticipantsUpdate');
      return;
    }

    // Nếu socket chưa connect, đợi connect xong rồi setup listener
    if (!this.socket) {
      console.warn('[Socket] Socket not initialized. Connecting first...');
      this.connect();
    }

    // Setup listener ngay cả khi chưa connect (sẽ được trigger khi connect)
    if (this.socket) {
      // Remove old listener nếu có
      this.socket.off('participants_update');
      
      this.socket.on('participants_update', (data) => {
        console.log('[Socket] ✅ Participants updated event received:', data);
        if (data && data.participants) {
          console.log('[Socket] Participants count:', data.participants.length);
        }
        callback(data);
      });
    } else {
      // Nếu vẫn chưa có socket, đợi một chút rồi thử lại
      setTimeout(() => {
        if (this.socket) {
          this.socket.off('participants_update');
          this.socket.on('participants_update', (data) => {
            console.log('[Socket] ✅ Participants updated event received (delayed):', data);
            if (data && data.participants) {
              console.log('[Socket] Participants count:', data.participants.length);
            }
            callback(data);
          });
        } else {
          console.error('[Socket] ❌ Cannot setup participants_update listener: Socket not available');
        }
      }, 1000);
    }
  }

  /**
   * Lắng nghe event update_stats (khi có vote mới)
   * @param {function} callback - Hàm callback nhận data: { question_id, stats: [{ option_id, label, vote_count }] }
   */
  onUpdateStats(callback) {
    // Nếu socket chưa connect, đợi connect xong rồi setup listener
    if (!this.socket) {
      console.warn('[Socket] Socket not initialized. Connecting first...');
      this.connect();
    }

    // Setup listener ngay cả khi chưa connect (sẽ được trigger khi connect)
    if (this.socket) {
      // Remove old listener nếu có
      this.socket.off('update_stats');
      
      this.socket.on('update_stats', (data) => {
        console.log('[Socket] Updated stats event:', data);
        callback(data);
      });
    } else {
      // Nếu vẫn chưa có socket, đợi một chút rồi thử lại
      setTimeout(() => {
        if (this.socket) {
          this.socket.off('update_stats');
          this.socket.on('update_stats', (data) => {
            console.log('[Socket] Updated stats event:', data);
            callback(data);
          });
        }
      }, 1000);
    }
  }

  /**
   * Host bắt đầu survey
   * @param {object} data - { meeting_id, question_id, text, options, image_url? }
   */
  startSurvey(data) {
    console.log('[Socket] startSurvey called with:', data);
    console.log('[Socket] Connection status:', this.isConnected, 'Socket exists:', !!this.socket);
    
    if (!this.socket) {
      console.warn('[Socket] Socket not initialized. Connecting first...');
      this.connect();
    }

    if (!this.isConnected && this.socket) {
      // Nếu chưa connect, đợi connect xong rồi emit
      this.socket.once('connect', () => {
        console.log('[Socket] Socket connected, emitting host_start_survey');
        this.socket.emit('host_start_survey', data);
        console.log('[Socket] ✅ Survey event emitted:', data);
      });
    } else if (this.socket) {
      // Nếu đã connect, emit ngay
      this.socket.emit('host_start_survey', data);
      console.log('[Socket] ✅ Survey event emitted:', data);
    } else {
      console.error('[Socket] ❌ Cannot emit: Socket not available');
    }
  }

  /**
   * Submit vote
   * @param {object} data - { meeting_id, user_id, question_id, option_id }
   */
  submitVote(data) {
    if (!this.socket || !this.isConnected) {
      console.warn('Socket not connected. Call connect() first.');
      return;
    }

    this.socket.emit('submit_vote', data);
    console.log('Submitted vote:', data);
  }

  /**
   * Ngắt kết nối socket
   */
  disconnect() {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
      this.isConnected = false;
      console.log('Socket disconnected');
    }
  }

  /**
   * Lắng nghe event joined_meeting (xác nhận đã join meeting)
   * @param {function} callback - Hàm callback nhận data: { meeting_id }
   */
  onJoinedMeeting(callback) {
    if (!this.socket) {
      this.connect();
    }

    if (this.socket) {
      this.socket.off('joined_meeting');
      this.socket.on('joined_meeting', (data) => {
        console.log('[Socket] Joined meeting confirmed:', data);
        if (callback && typeof callback === 'function') {
          callback(data);
        }
      });
    }
  }

  /**
   * Request participants list từ server (nếu cần)
   * @param {string|number} meetingId - ID của meeting
   */
  requestParticipants(meetingId) {
    if (!this.socket || !this.isConnected) {
      console.warn('[Socket] Socket not connected. Cannot request participants.');
      return;
    }

    // Emit event để request participants list
    this.socket.emit('request_participants', { meeting_id: meetingId });
    console.log('[Socket] Requested participants list for meeting:', meetingId);
  }

  /**
   * Lắng nghe event error từ server
   * @param {function} callback - Hàm callback nhận error: { message }
   */
  onError(callback) {
    if (!this.socket || !this.isConnected) {
      console.warn('Socket not connected. Call connect() first.');
      return;
    }

    this.socket.on('error', (error) => {
      console.error('Socket error:', error);
      callback(error);
    });
  }

  /**
   * Xóa listener cho một event cụ thể
   * @param {string} eventName - Tên event
   */
  off(eventName) {
    if (this.socket) {
      this.socket.off(eventName);
    }
  }

  /**
   * Xóa tất cả listeners
   */
  removeAllListeners() {
    if (this.socket) {
      this.socket.removeAllListeners();
    }
  }

  /**
   * Kiểm tra trạng thái kết nối
   * @returns {boolean}
   */
  getConnectionStatus() {
    return this.isConnected && this.socket?.connected;
  }
}

// Tạo instance duy nhất (Singleton)
const socketService = new SocketService();

// Export service
export default socketService;

