import React, { useState, useEffect } from 'react';
import { Table, Tag, Space, Typography, Button, Modal, Progress, Form, Input } from 'antd';
import { PlayCircleOutlined, DownloadOutlined, ReloadOutlined } from '@ant-design/icons';
import axios from 'axios';
import dayjs from 'dayjs';

const { Title } = Typography;

const RecordingsHistory = () => {
    const [recordings, setRecordings] = useState([]);
    const [loading, setLoading] = useState(false);
    const [previewVisible, setPreviewVisible] = useState(false);
    const [selectedVideo, setSelectedVideo] = useState(null);
    const [email, setEmail] = useState(sessionStorage.getItem('host_email') || '');
    const [isAuthorized, setIsAuthorized] = useState(!!sessionStorage.getItem('host_email'));

    const fetchRecordings = async (targetEmail) => {
        const mailToUse = targetEmail || email;
        if (!mailToUse) return;

        setLoading(true);
        try {
            const response = await axios.get(`${import.meta.env.VITE_API_URL}/api/recordings`, {
                params: { email: mailToUse }
            });
            setRecordings(response.data.data);
            setIsAuthorized(true);
            sessionStorage.setItem('host_email', mailToUse);
        } catch (error) {
            console.error('Failed to fetch recordings:', error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (isAuthorized && email) {
            fetchRecordings();
        }
    }, [isAuthorized]);

    const handleEmailSubmit = (values) => {
        setEmail(values.email);
        fetchRecordings(values.email);
    };

    const handleLogout = () => {
        setIsAuthorized(false);
        setEmail('');
        setRecordings([]);
        sessionStorage.removeItem('host_email');
    };

    const handlePlay = (recording) => {
        setSelectedVideo(recording);
        setPreviewVisible(true);
    };

    const columns = [
        {
            title: 'Meeting Topic',
            dataIndex: 'meeting_topic',
            key: 'meeting_topic',
        },
        {
            title: 'Date',
            dataIndex: 'start_time',
            key: 'start_time',
            render: (text) => dayjs(text).format('YYYY-MM-DD HH:mm:ss'),
        },
        {
            title: 'Duration',
            dataIndex: 'duration',
            key: 'duration',
            render: (seconds) => seconds ? `${Math.floor(seconds / 60)}m ${seconds % 60}s` : '-',
        },
        {
            title: 'Status',
            dataIndex: 'status',
            key: 'status',
            render: (status) => {
                let color = 'blue';
                if (status === 'completed') color = 'green';
                if (status === 'failed') color = 'red';
                return <Tag color={color}>{status.toUpperCase()}</Tag>;
            },
        },
        {
            title: 'Action',
            key: 'action',
            render: (_, record) => (
                <Space size="middle">
                    <Button
                        icon={<PlayCircleOutlined />}
                        disabled={record.status !== 'completed'}
                        onClick={() => handlePlay(record)}
                    >
                        Play
                    </Button>
                    <Button
                        icon={<DownloadOutlined />}
                        disabled={record.status !== 'completed'}
                        href={`${import.meta.env.VITE_API_URL}/api/recordings/download/${record.id}`}
                        target="_blank"
                    >
                        Download
                    </Button>
                </Space>
            ),
        },
    ];

    if (!isAuthorized) {
        return (
            <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '80vh' }}>
                <div style={{ width: 400, padding: 32, boxShadow: '0 4px 12px rgba(0,0,0,0.1)', borderRadius: 8, background: '#fff' }}>
                    <Title level={3} style={{ textAlign: 'center', marginBottom: 24 }}>Access Recording History</Title>
                    <Typography.Paragraph>Please enter your host email address to view your meeting recordings.</Typography.Paragraph>
                    <Form onFinish={handleEmailSubmit} layout="vertical">
                        <Form.Item
                            name="email"
                            label="Host Email"
                            rules={[{ required: true, type: 'email', message: 'Please enter a valid email!' }]}
                        >
                            <Input placeholder="name@example.com" size="large" />
                        </Form.Item>
                        <Form.Item>
                            <Button type="primary" htmlType="submit" block size="large" loading={loading}>
                                View History
                            </Button>
                        </Form.Item>
                    </Form>
                </div>
            </div>
        );
    }

    return (
        <div style={{ padding: '24px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
                <Space align="center">
                    <Title level={2} style={{ margin: 0 }}>Recording History</Title>
                    <Button icon={<ReloadOutlined />} onClick={() => fetchRecordings()} loading={loading} />
                    <Tag color="cyan">Host: {email}</Tag>
                </Space>
                <Button onClick={handleLogout} danger>Change Email / Logout</Button>
            </div>

            <Table
                columns={columns}
                dataSource={recordings}
                loading={loading}
                rowKey="id"
                pagination={{ pageSize: 10 }}
            />

            <Modal
                title={selectedVideo?.meeting_topic || 'Preview'}
                open={previewVisible}
                onCancel={() => setPreviewVisible(false)}
                footer={null}
                width={800}
            >
                {selectedVideo && (
                    <video key={selectedVideo.id} width="100%" controls autoPlay>
                        <source src={`${import.meta.env.VITE_API_URL}/api/proxy/image?url=${encodeURIComponent(`http://localstack:4566/${selectedVideo.s3_bucket}/${selectedVideo.s3_key}`)}`} type="video/mp4" />
                        Your browser does not support the video tag.
                    </video>
                )}
            </Modal>
        </div>
    );
};

export default RecordingsHistory;
