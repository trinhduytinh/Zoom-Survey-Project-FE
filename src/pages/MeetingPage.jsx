import { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Card, Button, message, Row, Col, Tabs, Typography, Result, Progress, List, Empty, Collapse } from 'antd';
import { ArrowLeftOutlined, PlayCircleOutlined } from '@ant-design/icons';
import ZoomEmbedded from '../components/Zoom/ZoomEmbedded';
import SurveyModal from '../components/Survey/SurveyModal';
import HostPanel from '../components/Survey/HostPanel';
import CustomPoll from '../components/Poll/CustomPoll';
import { useMeeting } from '../hooks';
import socketService from '../services/socket';
import { MESSAGES, TAB_KEYS, API_CONFIG } from '../utils';
import RecordingControls from '../components/Recording/RecordingControls';
import axios from 'axios';
import './MeetingPage.scss';

const { Text } = Typography;

const SDK_KEY = import.meta.env.VITE_ZOOM_SDK_KEY;

const MeetingPage = () => {
  const location = useLocation();
  const navigate = useNavigate();

  // Custom hooks
  const {
    loading,
    joined,
    role,
    meetingId,
    zoomMeetingNumber,
    meetingTopic,
    meetingData,
  } = useMeeting(location.state);

  // Local states
  const [surveyData, setSurveyData] = useState(null);
  const [surveyVisible, setSurveyVisible] = useState(false);
  const [receivedSurveys, setReceivedSurveys] = useState([]);
  const [votedQuestions, setVotedQuestions] = useState([]);
  const [stats, setStats] = useState([]);
  const [participants, setParticipants] = useState([]);
  const [pollStats, setPollStats] = useState([]);
  const [loadingPollStats, setLoadingPollStats] = useState(false);
  const [activeUserTab, setActiveUserTab] = useState(TAB_KEYS.UNANSWERED);

  /**
   * Fetch results for all polls in this meeting
   */
  const fetchPollResults = async () => {
    if (!zoomMeetingNumber) return;
    setLoadingPollStats(true);
    try {
      const resp = await axios.get(`${API_CONFIG.BASE_URL}/api/surveys/questions`, {
        params: { meetingId: zoomMeetingNumber }
      });
      const allQuestions = resp.data.data || [];

      const results = await Promise.all(
        allQuestions.map(async (q) => {
          try {
            const rResp = await axios.get(`${API_CONFIG.BASE_URL}/api/poll/results`, {
              params: { meetingId: zoomMeetingNumber, questionId: q.id }
            });
            return {
              question_id: q.id,
              question_text: q.content || q.text,
              stats: rResp.data.data
            };
          } catch (e) {
            return null;
          }
        })
      );
      setPollStats(results.filter(r => r !== null && r.stats.length > 0));
    } catch (error) {
      console.error('Fetch poll results error:', error);
    } finally {
      setLoadingPollStats(false);
    }
  };

  useEffect(() => {
    if (activeUserTab === TAB_KEYS.POLL_RESULTS) {
      fetchPollResults();
    }
  }, [activeUserTab, zoomMeetingNumber]);

  /**
   * Connect to socket when meeting is joined
   */
  useEffect(() => {
    if (joined && zoomMeetingNumber && meetingData.userName) {
      // Setup socket event handlers
      const handleReceiveSurvey = (data) => {
        console.log('Received survey data from socket:', data);

        const formattedData = {
          question_id: data.question_id,
          text: data.text,
          type: data.type || 'single_choice',
          options: data.options.map((opt, index) => ({
            id: opt.id || opt.option_id || index + 1,
            label: opt.label || opt.text || opt.name || `Option ${index + 1}`,
            image_url: opt.image_url || null,
          })),
          image_url: data.image_url,
        };

        console.log('Formatted survey data:', formattedData);

        // Add to received surveys for users
        if (role === 0) {
          setReceivedSurveys(prev => {
            const exists = prev.some(s => s.question_id === formattedData.question_id);
            if (!exists) {
              return [formattedData, ...prev];
            }
            return prev;
          });
        }

        setSurveyData(formattedData);
        setSurveyVisible(true);
      };

      const handleStatsUpdate = (data) => {
        setStats(prevStats => {
          const existingIndex = prevStats.findIndex(s => s.question_id === data.question_id);
          if (existingIndex >= 0) {
            const newStats = [...prevStats];
            newStats[existingIndex] = data;
            return newStats;
          } else {
            return [data, ...prevStats];
          }
        });
      };

      const handleParticipantsUpdate = (data) => {
        if (data && data.participants) {
          setParticipants(data.participants);
        }
      };

      const handleError = (error) => {
        message.error(error.message || MESSAGES.ERROR_SOCKET_CONNECTION);
      };

      // Setup socket connection
      const socket = socketService.connect();

      socketService.onReceiveSurvey(handleReceiveSurvey);
      socketService.onUpdateStats(handleStatsUpdate);
      socketService.onError(handleError);

      if (role === 1) {
        socketService.onParticipantsUpdate(handleParticipantsUpdate);
      }

      // Join meeting
      socketService.joinMeeting(zoomMeetingNumber, meetingData.userName, role);

      // Request participants if host
      if (role === 1) {
        setTimeout(() => {
          socketService.requestParticipants(zoomMeetingNumber);
        }, 500);
      }

      // Cleanup
      return () => {
        socketService.off('receive_survey');
        socketService.off('update_stats');
        socketService.off('participants_update');
        socketService.off('error');
      };
    }
  }, [joined, zoomMeetingNumber, role, meetingData.userName]);

  /**
   * Handle survey submission
   */
  const handleSubmitSurvey = async (optionIds) => {
    if (!zoomMeetingNumber || !surveyData) {
      message.error(MESSAGES.ERROR_MISSING_DATA);
      return;
    }

    const userName = meetingData.userName || 'User';

    try {
      socketService.submitVote({
        meeting_id: zoomMeetingNumber,
        user_name: userName,
        question_id: surveyData.question_id,
        option_ids: optionIds,
      });

      // Add to voted questions
      setVotedQuestions(prev => {
        if (!prev.includes(surveyData.question_id)) {
          return [...prev, surveyData.question_id];
        }
        return prev;
      });

      message.success(MESSAGES.SUCCESS_VOTE_SUBMITTED);
    } catch (error) {
      throw error;
    }
  };

  /**
   * Handle host starting survey
   */
  const handleStartSurvey = (questionData) => {
    if (!zoomMeetingNumber) {
      message.error(MESSAGES.ERROR_MISSING_MEETING_NUMBER);
      return;
    }

    const dataToSend = {
      ...questionData,
      meeting_id: zoomMeetingNumber,
    };

    try {
      console.log('[MeetingPage] Broadcasting survey:', dataToSend);
      socketService.startSurvey(dataToSend);
      message.success(MESSAGES.SUCCESS_SURVEY_STARTED);
    } catch (error) {
      console.error('[MeetingPage] Error broadcasting survey:', error);
      message.error(MESSAGES.ERROR_STARTING_SURVEY + (error.message || ''));
    }
  };

  /**
   * Render error screen if no state
   */
  const renderErrorScreen = () => {
    return (
      <div className="meeting-page-error">
        <Result
          status="error"
          title={MESSAGES.ERROR_NO_MEETING_INFO}
          subTitle={MESSAGES.INFO_PLEASE_RETURN_DASHBOARD}
          extra={[
            <Button
              type="primary"
              key="back"
              icon={<ArrowLeftOutlined />}
              onClick={() => navigate('/')}
            >
              {MESSAGES.ACTION_BACK_TO_DASHBOARD}
            </Button>
          ]}
        />
      </div>
    );
  };

  /**
   * Render Header
   */
  const renderHeader = () => {
    return (
      <div className="meeting-header">
        <div className="meeting-header-left">
          <Text strong>Meeting ID:</Text>
          <Text className="meeting-id">{meetingData.meetingNumber}</Text>
        </div>
        <div className="meeting-header-right">
          <Text strong>Topic:</Text>
          <Text className="meeting-topic">{meetingTopic || 'Demo Zoom Survey'}</Text>
        </div>
      </div>
    );
  };

  /**
   * Render Sidebar cho Host
   */
  const renderHostSidebar = () => {
    return (
      <div className="host-sidebar-container">
        <RecordingControls
          meetingId={meetingId}
          zoomMeetingId={meetingData.meetingNumber}
          joinUrl={`https://zoom.us/wc/join/${meetingData.meetingNumber}`} // Default to web client join URL
          password={meetingData.password}
        />
        <Card className="meeting-sidebar-card">
          <HostPanel
            meetingId={meetingId}
            zoomMeetingNumber={meetingData.meetingNumber}
            meetingPassword={meetingData.password}
            stats={stats}
            participants={participants}
            onStartSurvey={handleStartSurvey}
          />
        </Card>
      </div>
    );
  };

  /**
   * Render user sidebar
   */
  const renderUserSidebar = () => {
    const unansweredSurveys = receivedSurveys.filter(
      survey => !votedQuestions.includes(survey.question_id)
    );

    const getTotalVotes = (questionStats) => {
      if (!questionStats || !questionStats.stats) return 0;
      return questionStats.stats.reduce((total, item) => total + (item.vote_count || 0), 0);
    };

    const getVotePercentage = (voteCount, totalVotes) => {
      if (totalVotes === 0) return 0;
      return Math.round((voteCount / totalVotes) * 100);
    };

    const tabItems = [
      {
        key: TAB_KEYS.UNANSWERED,
        label: `${MESSAGES.LABEL_UNANSWERED_QUESTIONS} (${unansweredSurveys.length})`,
        children: (
          <div className="user-unanswered-surveys">
            {unansweredSurveys.length > 0 ? (
              <List
                dataSource={unansweredSurveys}
                renderItem={(survey) => (
                  <List.Item
                    actions={[
                      <Button
                        key="answer"
                        type="primary"
                        size="small"
                        icon={<PlayCircleOutlined />}
                        onClick={() => {
                          setSurveyData(survey);
                          setSurveyVisible(true);
                        }}
                      >
                        {MESSAGES.ACTION_ANSWER}
                      </Button>
                    ]}
                  >
                    <List.Item.Meta
                      title={survey.text}
                      description={`${survey.options?.length || 0} ${MESSAGES.LABEL_ANSWERS}`}
                    />
                  </List.Item>
                )}
              />
            ) : (
              <Empty
                description={MESSAGES.INFO_NO_UNANSWERED_QUESTIONS}
                image={Empty.PRESENTED_IMAGE_SIMPLE}
              />
            )}
          </div>
        ),
      },
      {
        key: TAB_KEYS.RESULTS,
        label: MESSAGES.LABEL_SURVEY_RESULTS,
        children: (
          <div className="user-results">
            {stats && stats.length > 0 ? (
              <Collapse
                items={stats.map((questionStats, index) => {
                  const totalVotes = getTotalVotes(questionStats);
                  return {
                    key: questionStats.question_id || index,
                    label: (
                      <div>
                        <div style={{ fontWeight: 'bold', marginBottom: '4px' }}>
                          {questionStats.question_text || `${MESSAGES.LABEL_QUESTION} ${questionStats.question_id}`}
                        </div>
                        <div style={{ fontSize: '12px', color: '#8c8c8c' }}>
                          {MESSAGES.LABEL_TOTAL_VOTES}: {totalVotes}
                        </div>
                      </div>
                    ),
                    children: (
                      <div className="results-list">
                        {questionStats.stats && questionStats.stats.map((item, idx) => {
                          const percentage = getVotePercentage(item.vote_count || 0, totalVotes);
                          const voteLabel = item.vote_count === 1 ? 'user' : 'users';
                          return (
                            <div key={item.option_id || idx} className="result-item">
                              <div className="result-label">
                                <span className="result-option-label">{item.label}</span>
                                <span className="result-count">
                                  {item.vote_count || 0} {voteLabel} ({percentage}%)
                                </span>
                              </div>
                              <Progress
                                percent={percentage}
                                showInfo={false}
                                strokeColor="#1890ff"
                                size="small"
                              />
                            </div>
                          );
                        })}
                      </div>
                    ),
                  };
                })}
                defaultActiveKey={stats.length > 0 ? [stats[0].question_id] : []}
              />
            ) : (
              <Empty
                description={MESSAGES.INFO_NO_RESULTS}
                image={Empty.PRESENTED_IMAGE_SIMPLE}
              >
                <Text type="secondary">
                  {MESSAGES.INFO_RESULTS_AFTER_VOTES}
                </Text>
              </Empty>
            )}
          </div>
        ),
      },
      {
        key: TAB_KEYS.POLL_RESULTS,
        label: 'Poll Results',
        children: (
          <div className="user-poll-results">
            <div style={{ marginBottom: 12, display: 'flex', justifyContent: 'flex-end' }}>
              <Button size="small" icon={<PlayCircleOutlined rotate={-90} />} onClick={fetchPollResults} loading={loadingPollStats}>
                Refresh
              </Button>
            </div>
            {pollStats.length > 0 ? (
              <Collapse
                items={pollStats.map((item) => ({
                  key: item.question_id,
                  label: <div style={{ fontWeight: 600 }}>{item.question_text}</div>,
                  children: (
                    <div className="results-list">
                      {item.stats.map((opt) => {
                        const total = item.stats.reduce((acc, curr) => acc + curr.vote_count, 0);
                        const percent = total > 0 ? Math.round((opt.vote_count / total) * 100) : 0;
                        return (
                          <div key={opt.option_id} className="result-item" style={{ marginBottom: 12 }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                              <Text size="small">{opt.label}</Text>
                              <Text size="small" strong>{opt.vote_count} votes ({percent}%)</Text>
                            </div>
                            <Progress percent={percent} showInfo={false} size="small" strokeColor="#722ed1" />
                          </div>
                        );
                      })}
                    </div>
                  )
                }))}
              />
            ) : (
              <Empty description="No poll data yet." />
            )}
          </div>
        )
      }
    ];

    return (
      <Card className="meeting-sidebar-card">
        <Tabs
          items={tabItems}
          size="small"
          activeKey={activeUserTab}
          onChange={setActiveUserTab}
        />
      </Card>
    );
  };

  /**
   * Render layout khi đã join meeting
   */
  const renderMeetingView = () => {
    return (
      <div className="meeting-page-container">
        {/* Header */}
        {renderHeader()}

        {/* Main Content */}
        <div className="meeting-main-content">
          <Row gutter={16} style={{ height: 'calc(100vh - 60px)' }}>
            {/* Cột trái: Zoom Meeting (70%) */}
            <Col xs={24} md={17} className="zoom-column">
              <div className="zoom-container">
                <ZoomEmbedded
                  meetingNumber={meetingData.meetingNumber}
                  userName={meetingData.userName}
                  password={meetingData.password}
                  signature={meetingData.signature}
                  role={meetingData.role}
                  sdkKey={SDK_KEY}
                />
              </div>
            </Col>

            {/* Cột phải: Sidebar (30%) */}
            <Col xs={24} md={7} className="sidebar-column">
              {role === 1 ? renderHostSidebar() : renderUserSidebar()}
            </Col>
          </Row>
        </div>
      </div>
    );
  };

  // Nếu không có state và chưa join, hiển thị error
  if (!location.state && !joined) {
    return renderErrorScreen();
  }

  // If loading
  if (loading) {
    return (
      <div className="meeting-page-loading">
        <Result
          status="info"
          title={MESSAGES.INFO_JOINING_MEETING}
          subTitle={MESSAGES.INFO_PLEASE_WAIT}
        />
      </div>
    );
  }

  return (
    <div className="meeting-page">
      {joined ? renderMeetingView() : renderErrorScreen()}

      {/* SurveyModal render ở ngoài cùng để hiện đè lên tất cả */}
      <SurveyModal
        visible={surveyVisible}
        surveyData={surveyData}
        onSubmit={handleSubmitSurvey}
        onCancel={() => setSurveyVisible(false)}
      />

      {/* Live Poll Overlay (SSE) */}
      <CustomPoll
        isHost={role === 1}
        meetingId={zoomMeetingNumber || meetingId}
        currentUserId={1}
      />
    </div>
  );
};

export default MeetingPage;
