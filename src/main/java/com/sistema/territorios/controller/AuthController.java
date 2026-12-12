package com.sistema.territorios.controller;

import org.springframework.security.core.Authentication;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

@RestController
@RequestMapping("/auth")
public class AuthController {

    @GetMapping("/me")
    public Map<String, Object> verificarAutenticacao(
            Authentication authentication) {

        return Map.of(
                "authenticated", authentication.isAuthenticated(),
                "username", authentication.getName()
        );
    }

    @GetMapping("/csrf")
    public Map<String, String> obterTokenCsrf(CsrfToken csrfToken) {

        return Map.of(
                "token", csrfToken.getToken(),
                "headerName", csrfToken.getHeaderName()
        );
    }
}