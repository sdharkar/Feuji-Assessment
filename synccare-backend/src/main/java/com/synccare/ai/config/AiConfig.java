package com.synccare.ai.config;

import org.springframework.ai.chat.client.ChatClient;
import org.springframework.ai.chat.model.ChatModel;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class AiConfig {

    @Bean
    public ChatClient chatClient(@Qualifier("ollamaChatModel") ChatModel chatModel) {
        return ChatClient.builder(chatModel)
                .defaultSystem("""
                        You are SyncCare AI Copilot, a FHIR R4 healthcare authorization expert.
                        You help providers improve their authorization requests before submission to payers.
                        Always respond with valid JSON only when asked. Be precise and clinically accurate.
                        """)
                .build();
    }
}
