package com.hospital_management.dto.ai;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.util.List;

public record AssistantChatRequest(
        @NotBlank(message = "Question cannot be empty")
        @Size(max = 4000, message = "Question cannot exceed 4000 characters")
        String question,

        @Size(max = 10, message = "Conversation history cannot exceed 10 messages")
        List<@Valid ChatMessage> history

) {
        public record ChatMessage(

                @NotBlank
                @Pattern(regexp = "user|assistant", message = "Invalid message role")
                String role,

                @NotBlank
                @Size(max = 4000, message = "Message cannot exceed 4000 characters")
                String content

        ){}
}
