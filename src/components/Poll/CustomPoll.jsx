import { useState, useEffect } from 'react';
import { Modal, Radio, Checkbox, Button, Image, message, Progress, Space, Typography, Card, Badge } from 'antd';
import { RocketOutlined, CheckCircleOutlined, BarChartOutlined, ZoomInOutlined } from '@ant-design/icons';
import { QUESTION_TYPES, API_CONFIG } from '../../utils';
import { getProxyImageUrl } from '../../utils/helpers';
import axios from 'axios';
import './CustomPoll.scss';

const { Text, Title } = Typography;

/**
 * CustomPoll Component
 * Handles real-time polling overlay via SSE
 */
const CustomPoll = ({ isHost, meetingId, currentUserId }) => {
    const [visible, setVisible] = useState(false);
    const [pollData, setPollData] = useState(null);
    const [results, setResults] = useState(null);
    const [selectedOptions, setSelectedOptions] = useState([]);
    const [hasVoted, setHasVoted] = useState(false);
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        if (!meetingId) return;

        // Initialize SSE connection
        const eventSource = new EventSource(`${API_CONFIG.BASE_URL}/api/poll/events?meetingId=${meetingId}`);

        eventSource.onmessage = (event) => {
            const data = JSON.parse(event.data);
            console.log('[SSE] Received event:', data);

            if (data.type === 'NEW_POLL') {
                setPollData(data.data);
                setResults(null);
                setHasVoted(false);
                setSelectedOptions([]);
                setVisible(true);
                message.info('New Live Poll Started!');
            } else if (data.type === 'UPDATE_RESULT') {
                setResults(data.data);
            }
        };

        eventSource.onerror = (err) => {
            console.error('[SSE] Error:', err);
            // eventSource.close();
        };

        return () => {
            eventSource.close();
        };
    }, [meetingId]);

    const handleSubmitVote = async () => {
        if (selectedOptions.length === 0) {
            message.warning('Please select an option');
            return;
        }

        setLoading(true);
        try {
            await axios.post(`${API_CONFIG.BASE_URL}/api/poll/vote`, {
                meetingId,
                userId: currentUserId,
                optionId: selectedOptions
            });
            setHasVoted(true);
            message.success('Vote submitted!');
        } catch (error) {
            console.error('Vote error:', error);
            message.error('Failed to submit vote');
        } finally {
            setLoading(false);
        }
    };

    const handleOptionChange = (value) => {
        if (pollData?.question_type === QUESTION_TYPES.MULTIPLE_CHOICE) {
            setSelectedOptions(value);
        } else {
            setSelectedOptions([value]);
        }
    };

    if (!visible || !pollData) return null;

    const totalVotes = results?.tally?.reduce((sum, item) => sum + (item.vote_count || 0), 0) || 0;

    return (
        <Modal
            open={visible}
            onCancel={() => setVisible(false)}
            footer={null}
            width={500}
            centered
            className="custom-poll-modal"
            title={
                <Space>
                    <RocketOutlined style={{ color: '#1890ff' }} />
                    <span>LIVE POLL</span>
                    <Badge status="processing" text="Real-time" />
                </Space>
            }
        >
            <div className="poll-content">
                <Title level={4} className="poll-question">
                    {pollData.question_text}
                </Title>

                {pollData.question_image && (
                    <div className="poll-image" style={{ textAlign: 'center', marginBottom: 16 }}>
                        <Image
                            src={getProxyImageUrl(pollData.question_image)}
                            crossOrigin="anonymous"
                            alt="Poll Illustration"
                            style={{
                                width: '100%',
                                maxHeight: '250px',
                                objectFit: 'contain',
                                borderRadius: 8,
                                border: '1px solid #f0f0f0'
                            }}
                            preview={{
                                mask: (
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                                        <ZoomInOutlined /> Zoom
                                    </div>
                                ),
                            }}
                        />
                    </div>
                )}

                <div className="poll-options">
                    {(!hasVoted && !isHost) ? (
                        // Voting View (Participant)
                        <>
                            {pollData.question_type === QUESTION_TYPES.MULTIPLE_CHOICE ? (
                                <Checkbox.Group onChange={handleOptionChange} style={{ width: '100%' }}>
                                    <Space direction="vertical" style={{ width: '100%' }}>
                                        {pollData.options.map(opt => (
                                            <Card key={opt.id} size="small" className="option-card">
                                                <Checkbox value={opt.id}>{opt.label}</Checkbox>
                                            </Card>
                                        ))}
                                    </Space>
                                </Checkbox.Group>
                            ) : pollData.question_type === QUESTION_TYPES.IMAGE_CHOICE ? (
                                <Radio.Group onChange={(e) => handleOptionChange(e.target.value)} value={selectedOptions[0]} style={{ width: '100%' }}>
                                    <Image.PreviewGroup>
                                        <div className="image-grid" style={{
                                            display: 'grid',
                                            gridTemplateColumns: 'repeat(2, 1fr)',
                                            gap: '16px',
                                            padding: '8px 0'
                                        }}>
                                            {pollData.options.map(opt => (
                                                <Card
                                                    key={opt.id}
                                                    hoverable
                                                    size="small"
                                                    className={`image-option ${selectedOptions.includes(opt.id) ? 'selected' : ''}`}
                                                    styles={{ body: { padding: '8px' } }}
                                                    onClick={() => handleOptionChange(opt.id)}
                                                    style={{
                                                        border: selectedOptions.includes(opt.id) ? '2px solid #1890ff' : '1px solid #f0f0f0',
                                                        backgroundColor: selectedOptions.includes(opt.id) ? '#e6f7ff' : '#fff',
                                                        borderRadius: '8px',
                                                        overflow: 'hidden'
                                                    }}
                                                >
                                                    <div style={{ marginBottom: 8 }}>
                                                        <Radio value={opt.id} checked={selectedOptions.includes(opt.id)}>
                                                            <Text strong={selectedOptions.includes(opt.id)}>{opt.label}</Text>
                                                        </Radio>
                                                    </div>
                                                    {opt.image_url && (
                                                        <div style={{ position: 'relative' }}>
                                                            <Image
                                                                src={getProxyImageUrl(opt.image_url)}
                                                                crossOrigin="anonymous"
                                                                alt={opt.label}
                                                                preview={{
                                                                    mask: <div style={{ fontSize: '12px' }}><ZoomInOutlined /> View</div>
                                                                }}
                                                                style={{
                                                                    width: '100%',
                                                                    height: '140px',
                                                                    objectFit: 'cover',
                                                                    borderRadius: '4px',
                                                                    cursor: 'zoom-in'
                                                                }}
                                                                onClick={(e) => e.stopPropagation()}
                                                            />
                                                        </div>
                                                    )}
                                                </Card>
                                            ))}
                                        </div>
                                    </Image.PreviewGroup>
                                </Radio.Group>
                            ) : (
                                <Radio.Group onChange={(e) => handleOptionChange(e.target.value)} style={{ width: '100%' }}>
                                    <Space direction="vertical" style={{ width: '100%' }}>
                                        {pollData.options.map(opt => (
                                            <Card key={opt.id} size="small" className="option-card">
                                                <Radio value={opt.id}>{opt.label}</Radio>
                                            </Card>
                                        ))}
                                    </Space>
                                </Radio.Group>
                            )}

                            <Button
                                type="primary"
                                block
                                size="large"
                                className="submit-btn"
                                style={{ marginTop: 24 }}
                                onClick={handleSubmitVote}
                                loading={loading}
                                icon={<CheckCircleOutlined />}
                            >
                                SUBMIT VOTE
                            </Button>
                        </>
                    ) : (
                        // Results View (Host or After Vote)
                        <div className="results-view">
                            <div className="results-header" style={{ marginBottom: 16, display: 'flex', justifyContent: 'space-between' }}>
                                <Text strong><BarChartOutlined /> Current Results</Text>
                                <Text type="secondary">{totalVotes} votes total</Text>
                            </div>

                            <Space direction="vertical" style={{ width: '100%' }} size="large">
                                {pollData.options.map(opt => {
                                    const tallyItem = results?.tally?.find(t => t.option_id === opt.id);
                                    const count = tallyItem?.vote_count || 0;
                                    const percent = totalVotes > 0 ? Math.round((count / totalVotes) * 100) : 0;

                                    return (
                                        <div key={opt.id} className="result-item">
                                            <div className="result-info" style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                                                <Text>{opt.label}</Text>
                                                <Text strong>{percent}% ({count})</Text>
                                            </div>
                                            <Progress
                                                percent={percent}
                                                strokeColor={percent > 0 ? '#1890ff' : '#d9d9d9'}
                                                showInfo={false}
                                                size="small"
                                            />
                                        </div>
                                    );
                                })}
                            </Space>

                            {isHost && (
                                <Button block style={{ marginTop: 24 }} onClick={() => setVisible(false)}>
                                    Close Panel (Keep Live)
                                </Button>
                            )}
                        </div>
                    )}
                </div>
            </div>
        </Modal>
    );
};

export default CustomPoll;
