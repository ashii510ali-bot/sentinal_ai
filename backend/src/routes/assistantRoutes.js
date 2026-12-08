
import express from "express";
import authMiddleware from "../middleware/authMiddleware.js";

import {
  createConversation,
  getConversations,
  sendMessage,
  getMessages,
  deleteConversation,
} from "../controllers/assistantController.js";

const router = express.Router();

// All assistant routes require authentication
router.use(authMiddleware);

// Create a new conversation
router.post("/conversations", createConversation);

// Get all conversations
router.get("/conversations", getConversations);

// Send a message to AI
router.post("/message", sendMessage);

// Get messages of a conversation
router.get("/conversations/:id/messages", getMessages);

// Delete a conversation
router.delete("/conversations/:id", deleteConversation);

export default router;
