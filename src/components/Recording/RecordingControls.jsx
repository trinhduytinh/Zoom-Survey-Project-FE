import React, { useState, useEffect } from 'react';
import { Button, Tag, Space, Card, Typography, Spin } from 'antd';
import { AudioOutlined, VideoCameraAddOutlined, StopOutlined, LoadingOutlined } from '@ant-design/icons';
import axios from 'axios';

const { Text } = Typography;

const RecordingControls = ({ meetingId, zoomMeetingId, joinUrl, password }) => {
    const [recordingStatus, setRecordingStatus] = useState('IDLE'); // IDLE, JOINING, RECORDING, STOPPING
    const [activeRecording, setActiveRecording] = useState(null);
    const [loading, setLoading] = useState(false);
    const [seconds, setSeconds] = useState(0);

    // Timer logic
    useEffect(() => {
        let interval = null;
        if (recordingStatus === 'RECORDING') {
            interval = setInterval(() => {
                setSeconds(prev => prev + 1);
            }, 1000);
        } else {
            clearInterval(interval);
            if (recordingStatus === 'IDLE') {
                setSeconds(0);
            }
        }
        return () => clearInterval(interval);
    }, [recordingStatus]);

    const formatDuration = (s) => {
        const hrs = Math.floor(s / 3600);
        const mins = Math.floor((s % 3600) / 60);
        const secs = s % 60;
        return [hrs, mins, secs]
            .map(v => (v < 10 ? '0' + v : v))
            .filter((v, i) => v !== '00' || i > 0)
            .join(':');
    };

    const startRecording = async () => {
        setLoading(true);
        setRecordingStatus('JOINING');
        try {
            const response = await axios.post(`${import.meta.env.VITE_API_URL}/api/recordings/start`, {
                meetingId,
                zoomMeetingId,
                joinUrl,
                password
            });
            setActiveRecording(response.data.data);
            setRecordingStatus('RECORDING');
        } catch (error) {
            console.error('Failed to start recording:', error);
            setRecordingStatus('IDLE');
        } finally {
            setLoading(false);
        }
    };

    const stopRecording = async () => {
        if (!activeRecording) return;
        setLoading(true);
        setRecordingStatus('STOPPING');
        try {
            await axios.post(`${import.meta.env.VITE_API_URL}/api/recordings/stop`, {
                recordingId: activeRecording.id
            });
            setRecordingStatus('IDLE');
            setActiveRecording(null);
        } catch (error) {
            console.error('Failed to stop recording:', error);
            setRecordingStatus('RECORDING');
        } finally {
            setLoading(false);
        }
    };

    return (
        <Card size="small" style={{ marginBottom: 16 }}>
            <Space align="center" style={{ width: '100%', justifyContent: 'space-between' }}>
                <Space>
                    <VideoCameraAddOutlined />
                    <Text strong>Recording Bot</Text>
                    {recordingStatus === 'RECORDING' && (
                        <Space>
                            <Tag color="red" icon={<LoadingOutlined />}>
                                LIVE
                            </Tag>
                            <Text type="danger" strong style={{ fontSize: '14px', fontFamily: 'monospace' }}>
                                {formatDuration(seconds)}
                            </Text>
                        </Space>
                    )}
                    {recordingStatus === 'JOINING' && (
                        <Tag color="blue">Bot Joining...</Tag>
                    )}
                </Space>

                <Space>
                    {recordingStatus === 'IDLE' ? (
                        <Button
                            type="primary"
                            danger
                            icon={<VideoCameraAddOutlined />}
                            onClick={startRecording}
                            loading={loading}
                        >
                            Start Recording
                        </Button>
                    ) : (
                        <Button
                            type="primary"
                            danger
                            icon={<StopOutlined />}
                            onClick={stopRecording}
                            loading={loading}
                        >
                            Stop Recording
                        </Button>
                    )}
                </Space>
            </Space>
        </Card>
    );
};

export default RecordingControls;
