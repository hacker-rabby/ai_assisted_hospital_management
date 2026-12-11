package com.hospital_management.service;

import com.hospital_management.dto.ai.AssistantChatRequest;
import com.hospital_management.dto.ai.AssistantChatResponse;
import org.springframework.ai.chat.client.ChatClient;
import org.springframework.ai.chat.messages.AssistantMessage;
import org.springframework.ai.chat.messages.Message;
import org.springframework.ai.chat.messages.SystemMessage;
import org.springframework.ai.chat.messages.UserMessage;
import org.springframework.ai.chat.prompt.Prompt;
import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.List;

@Service
public class AssistantService {

    private static final String SYSTEM_PROMPT = """
            You are the AI assistant of a hospital management system.

            Provide clear, helpful, and medically responsible general health information.
            Use previous conversation messages to understand follow-up questions.
            Do not claim to diagnose diseases or replace professional medical advice.
            For emergencies, advise users to seek immediate medical attention.
            Never invent patient records, hospital data, doctors, appointments, or medical history.
            Do not claim access to hospital records unless that information is explicitly provided.
            """;

    private final ChatClient chatClient;

    public AssistantService(ChatClient.Builder chatClientBuilder) {
        this.chatClient = chatClientBuilder.build();
    }

    public AssistantChatResponse chat(AssistantChatRequest request) {

        List<Message> messages = new ArrayList<>();

        messages.add(new SystemMessage(SYSTEM_PROMPT));

        List<AssistantChatRequest.ChatMessage> history =
                request.history() == null ? List.of() : request.history();

        int start = Math.max(0, history.size() - 10);

        for (int i = start; i < history.size(); i++) {

            AssistantChatRequest.ChatMessage message = history.get(i);

            if ("user".equals(message.role())) {
                messages.add(new UserMessage(message.content()));
            } else if ("assistant".equals(message.role())) {
                messages.add(new AssistantMessage(message.content()));
            }
        }

        messages.add(new UserMessage(request.question()));

        String answer = chatClient
                .prompt(new Prompt(messages))
                .call()
                .content();

        return new AssistantChatResponse(answer);
    }
}