package com.pathwise.backend.config;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.CommandLineRunner;
import org.springframework.core.io.ClassPathResource;
import org.springframework.jdbc.datasource.init.ResourceDatabasePopulator;
import org.springframework.stereotype.Component;

import javax.sql.DataSource;

@Component
@org.springframework.boot.autoconfigure.condition.ConditionalOnProperty(name = "pathwise.schema.legacy-init", havingValue = "true")
@RequiredArgsConstructor
@Slf4j
public class DatabaseInitializer implements CommandLineRunner {

    private final DataSource dataSource;

    @Override
    public void run(String... args) {
        try {
            log.info("Executing schema.sql on Supabase PostgreSQL...");
            ResourceDatabasePopulator populator = new ResourceDatabasePopulator();
            populator.addScript(new ClassPathResource("schema.sql"));
            populator.setContinueOnError(false);
            populator.execute(dataSource);
            log.info("schema.sql executed successfully! Database schema and base structure are verified.");
        } catch (Exception e) {
            throw new IllegalStateException("Legacy schema initialization failed", e);
        }
    }
}
