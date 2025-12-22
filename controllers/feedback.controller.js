import axios from 'axios';
import db from '../utils/db.js';

export const submitFeedback = async (req, res) => {
  const { videoId, feedback } = req.body;
  const userId = req.user.id; // From auth middleware

  if (!feedback || feedback.trim().length === 0) {
    return res.status(400).json({ message: 'Feedback is required' });
  }

  if (!videoId) {
    return res.status(400).json({ message: 'Video ID is required' });
  }

  try {
    // 1. Summarize the feedback using ApyHub
    let feedbackSummary = feedback;
    
    try {
      const summaryResponse = await axios.post(
        'https://api.apyhub.com/ai/summarize-text',
        {
          text: feedback,
          summary_length: 'short',
          output_language: 'en'
        },
        {
          headers: {
            'apy-token': process.env.API_SUMMARIZATION,
            'Content-Type': 'application/json'
          }
        }
      );
      
      feedbackSummary = summaryResponse.data.data || feedback;
    } catch (summaryError) {
      console.warn('⚠️ Summarization failed, using original feedback:', summaryError.message);
    }

    // 2. Store feedback in database
    await db.promise().query(
      `INSERT INTO feedbacks (user_id, video_id, feedback_text, feedback_summary) 
       VALUES (?, ?, ?, ?)`,
      [userId, videoId, feedback, feedbackSummary]
    );

    res.json({ 
      message: 'Feedback submitted successfully',
      summary: feedbackSummary
    });

  } catch (error) {
    console.error('❌ Feedback submission error:', error);
    res.status(500).json({ message: 'Failed to submit feedback' });
  }
};

// Admin only - get all feedbacks
export const getAllFeedbacks = async (req, res) => {
  const { page = 1, limit = 20 } = req.query;
  const offset = (page - 1) * limit;

  try {
    const [feedbacks] = await db.promise().query(
      `SELECT 
        f.id,
        f.video_id,
        f.feedback_summary,
        f.created_at,
        u.name as user_name,
        u.email as user_email
       FROM feedbacks f
       JOIN users u ON f.user_id = u.id
       ORDER BY f.created_at DESC
       LIMIT ? OFFSET ?`,
      [parseInt(limit), parseInt(offset)]
    );

    const [totalCount] = await db.promise().query(
      'SELECT COUNT(*) as total FROM feedbacks'
    );

    res.json({
      feedbacks,
      total: totalCount[0].total,
      page: parseInt(page),
      totalPages: Math.ceil(totalCount[0].total / limit)
    });

  } catch (error) {
    console.error('❌ Error fetching feedbacks:', error);
    res.status(500).json({ message: 'Failed to fetch feedbacks' });
  }
};

// Admin only - get detailed feedback
export const getFeedbackDetails = async (req, res) => {
  const { id } = req.params;

  try {
    const [feedbacks] = await db.promise().query(
      `SELECT 
        f.*,
        u.name as user_name,
        u.email as user_email
       FROM feedbacks f
       JOIN users u ON f.user_id = u.id
       WHERE f.id = ?`,
      [id]
    );

    if (feedbacks.length === 0) {
      return res.status(404).json({ message: 'Feedback not found' });
    }

    res.json(feedbacks[0]);

  } catch (error) {
    console.error('❌ Error fetching feedback details:', error);
    res.status(500).json({ message: 'Failed to fetch feedback' });
  }
};