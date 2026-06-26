package com.synccare.fhir.config;

import ca.uhn.fhir.context.FhirContext;
import ca.uhn.fhir.parser.IParser;
import ca.uhn.fhir.validation.FhirValidator;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

/**
 * HAPI FHIR R4 configuration — creates shared context, parser, and validator beans.
 */
@Configuration
public class HapiFhirConfig {

    /**
     * HAPI FHIR R4 context — thread-safe and expensive to create, singleton.
     */
    @Bean
    public FhirContext fhirContext() {
        FhirContext ctx = FhirContext.forR4();
        // Performance: use lenient parsing mode
        ctx.getParserOptions().setStripVersionsFromReferences(false);
        return ctx;
    }

    /**
     * JSON parser for serializing/deserializing FHIR resources.
     */
    @Bean
    public IParser fhirJsonParser(FhirContext fhirContext) {
        IParser parser = fhirContext.newJsonParser();
        parser.setPrettyPrint(false);
        return parser;
    }

    /**
     * FHIR R4 validator with built-in profile validation.
     */
    @Bean
    public FhirValidator fhirValidator(FhirContext fhirContext) {
        FhirValidator validator = fhirContext.newValidator();
        // Instance validator for R4 schema + schematron validation
        ca.uhn.fhir.validation.IValidatorModule module =
                new org.hl7.fhir.common.hapi.validation.validator.FhirInstanceValidator(fhirContext);
        validator.registerValidatorModule(module);
        return validator;
    }
}
