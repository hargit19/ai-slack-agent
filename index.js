import express from "express";
import axios from "axios";
import bodyParser from "body-parser";

const app = express();
app.use(bodyParser.json());

const PORT = process.env.PORT || 3000;

// ENV VARIABLES
const SLACK_BOT_TOKEN = process.env.SLACK_BOT_TOKEN;
// const OPENAI_API_KEY = process.env.OPENAI_API_KEY;
const GEMINI_API_KEY = process.env.GEMINI_API_KEY;

// 🔹 Health check (important for Render)
app.get("/", (req, res) => {
  res.send("Slack AI Bot is running 🚀");
});

// 🔹 Slack Events Endpoint
app.post("/slack/events", async (req, res) => {
  const { type, event } = req.body;

  // Slack verification
  if (type === "url_verification") {
    return res.send({ challenge: req.body.challenge });
  }

  // Avoid bot loops
  if (event?.bot_id) {
    return res.sendStatus(200);
  }

  try {
    if (event && event.text) {
      const userMessage = event.text;

      // ====== CHOOSE ONE ======

      // 🔹 OPTION 1: OpenAI
    //   const aiResponse = await axios.post(
    //     "https://api.openai.com/v1/chat/completions",
    //     {
    //       model: "gpt-4o-mini",
    //       messages: [{ role: "user", content: userMessage }]
    //     },
    //     {
    //       headers: {
    //         Authorization: `Bearer ${OPENAI_API_KEY}`
    //       }
    //     }
    //   );

    //   const reply =
    //     aiResponse.data.choices[0].message.content;

      // 🔹 OPTION 2: Gemini (uncomment if needed)
      
      const geminiRes = await axios.post(
        `https://generativelanguage.googleapis.com/v1/models/gemini-pro:generateContent?key=${GEMINI_API_KEY}`,
        {
          contents: [{ parts: [{ text: userMessage }] }]
        }
      );

      const reply =
        geminiRes.data.candidates[0].content.parts[0].text;
      

      // Send message to Slack
      await axios.post(
        "https://slack.com/api/chat.postMessage",
        {
          channel: event.channel,
          text: reply
        },
        {
          headers: {
            Authorization: `Bearer ${SLACK_BOT_TOKEN}`
          }
        }
      );
    }

    res.sendStatus(200);
  } catch (error) {
    console.error(error?.response?.data || error.message);
    res.sendStatus(500);
  }
});

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});