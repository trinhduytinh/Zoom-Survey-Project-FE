import { useEffect, useRef, useState } from 'react';
import ZoomMtgEmbedded from '@zoom/meetingsdk/embedded';
import { MESSAGES, ZOOM_CONFIG } from '../../utils';
import './ZoomEmbedded.scss';

const ZoomEmbedded = ({
  meetingNumber,
  userName,
  password,
  signature,
  role = 0,
  sdkKey
}) => {
  const clientRef = useRef(null);
  const initRef = useRef(false);
  const joiningRef = useRef(false);
  const joinedRef = useRef(false);
  const resizeHandlerRef = useRef(null);
  const [error, setError] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // Validate Props
    if (!meetingNumber || !userName || !signature || !sdkKey) {
      return;
    }

    // Guard: If already joined or joining, skip re-initialization
    if (joinedRef.current || joiningRef.current) {
      return;
    }

    // Set joiningRef immediately to block duplicate runs in StrictMode
    joiningRef.current = true;

    const initializeZoom = async () => {
      try {
        setIsLoading(true);

        // 2. Create Client (chỉ tạo 1 lần)
        if (!clientRef.current) {
          clientRef.current = ZoomMtgEmbedded.createClient();
        }

        const client = clientRef.current;
        const meetingSDKElement = document.getElementById('zmmtg-root');

        // Get parent container size dynamically
        const parentContainer = meetingSDKElement.parentElement;
        const containerWidth = parentContainer.offsetWidth || window.innerWidth * 0.7;
        const containerHeight = parentContainer.offsetHeight || window.innerHeight - 200;

        // Init SDK with sdkKey (only once)
        if (!initRef.current) {
          await client.init({
            zoomAppRoot: meetingSDKElement,
            language: ZOOM_CONFIG.LANGUAGE,
            sdkKey: sdkKey,
            customize: {
              video: {
                isResizable: true,
                defaultViewType: 'gallery',
                viewSizes: {
                  default: {
                    width: containerWidth,
                    height: containerHeight
                  }
                }
              },
              toolbar: {
                placement: 'bottom'
              }
            }
          });
          initRef.current = true;
        }

        // Join Meeting
        if (!joinedRef.current) {
          const displayName = role === 1 ? `${userName} (Host)` : userName;

          await client.join({
            signature: signature,
            meetingNumber: String(meetingNumber),
            userName: displayName,
            password: password || '',
            role: Number(role ?? 0),
          });
          joinedRef.current = true;
          joiningRef.current = false;
        }

        setIsLoading(false);

        // Lock video dimensions - prevent Zoom SDK from auto-resizing
        const lockVideoSize = () => {
          if (clientRef.current) {
            try {
              clientRef.current.updateVideoOptions({
                viewSizes: {
                  default: {
                    width: containerWidth,
                    height: containerHeight
                  }
                }
              });
            } catch (err) {
              console.log('Failed to lock video size:', err);
            }
          }
        };

        // Lock size immediately after join
        setTimeout(lockVideoSize, 500);

        // Re-lock if SDK tries to change it
        setTimeout(lockVideoSize, 2000);
        setTimeout(lockVideoSize, 4000);

        // Auto-claim host if role is host
        if (role === 1) {
          setTimeout(() => {
            try {
              if (typeof client.makeHost === 'function') {
                const currentUser = client.getCurrentUser();
                if (currentUser && currentUser.userId) {
                  client.makeHost(currentUser.userId).catch(() => { });
                }
              }
            } catch (err) {
              // Host claim not supported
            }
          }, 2000);
        }

        // Listen for connection changes
        client.on('connection-change', (payload) => {
          if (payload.state === 'Closed') {
            setTimeout(() => {
              window.location.href = '/';
            }, 1000);
          }
        });

      } catch (error) {
        // Handle duplicate join error
        if (error.errorCode === 5012) {
          setError(MESSAGES.INFO_MEETING_RELOADING);
          setTimeout(() => {
            window.location.reload();
          }, 1500);
        } else {
          setError(error.reason || error.message || MESSAGES.ERROR_ZOOM_JOIN_FAILED);
        }

        setIsLoading(false);
        joiningRef.current = false;
      }
    };

    initializeZoom();

    // Leave meeting when closing tab/browser
    const handleBeforeUnload = (e) => {
      if (clientRef.current && joinedRef.current) {
        try {
          clientRef.current.leaveMeeting();
        } catch (error) {
          // Silent fail
        }
      }
    };

    window.addEventListener('beforeunload', handleBeforeUnload);

    // Cleanup - Leave meeting when component unmounts
    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
      if (resizeHandlerRef.current) {
        window.removeEventListener('resize', resizeHandlerRef.current);
      }

      if (clientRef.current && joinedRef.current) {
        try {
          clientRef.current.leaveMeeting();

          if (typeof clientRef.current.destroyClient === 'function') {
            clientRef.current.destroyClient();
          }
        } catch (error) {
          // Silent fail
        }
      }

      clientRef.current = null;
      initRef.current = false;
      joinedRef.current = false;
      joiningRef.current = false;
    };
  }, [meetingNumber, userName, password, signature, role, sdkKey]);

  return (
    <div className="zoom-embedded-container">
      {error && <div style={{ color: 'red', padding: 20 }}>{MESSAGES.ERROR_ZOOM}: {error}</div>}

      <div
        id="zmmtg-root"
        className="zoom-meeting-root"
      ></div>
    </div>
  );
};

export default ZoomEmbedded;