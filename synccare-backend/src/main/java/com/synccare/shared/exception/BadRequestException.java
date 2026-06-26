package com.synccare.shared.exception;

public class BadRequestException extends RuntimeException {
    public BadRequestException(String message) { super(message); }
}
