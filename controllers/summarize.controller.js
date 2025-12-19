import axios from 'axios';

export const summarizeText = async (req, res) => {
  const { text, summary_length = 'short', output_language = 'en' } = req.body;

  // Basic validation
  if (!text || text.trim().length === 0) {
    return res.status(400).json({ message: 'Text is required' });
  }

  const allowedLengths = ['short', 'medium', 'long'];
  if (!allowedLengths.includes(summary_length)) {
    return res.status(400).json({ message: 'Invalid summary length' });
  }

  try {
    const response = await axios.post(
      'https://api.apyhub.com/ai/summarize-text',
      {
        text,
        summary_length,
        output_language
      },
      {
        headers: {
          'apy-token': process.env.API_SUMMARIZATION,
          'Content-Type': 'application/json'
        }
      }
    );

    res.json({
      summary: response.data,
      language: output_language,
      length: summary_length
    });

  } catch (error) {
    console.error('❌ ApyHub Error:', error.response?.data || error.message);
    res.status(500).json({ message: 'Summarization failed' });
  }
};
