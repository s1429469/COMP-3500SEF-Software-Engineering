package com.mu88.backend.business.controller;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RestController;

/**
 * Serves workspace HTML byte-for-byte. The existing demo.js URL is an HTTP alias
 * for the new adapter, so no HTML or original JavaScript file needs editing.
 */
@RestController
public class OriginalFrontendController {
    private final Path root;

    public OriginalFrontendController(@Value("${mu88.frontend.root:}") String configured) {
        Path working = Path.of(System.getProperty("user.dir")).toAbsolutePath().normalize();
        root = configured.isBlank()
                ? (Files.isDirectory(working.resolve("customer")) ? working : working.getParent())
                : Path.of(configured).toAbsolutePath().normalize();
    }

    @GetMapping("/")
    public ResponseEntity<Void> home() {
        return ResponseEntity.status(302).header("Location", "/index.html").build();
    }

    @GetMapping(value="/index.html", produces="text/html;charset=UTF-8")
    public ResponseEntity<byte[]> index() throws IOException {
        return file("index.html");
    }

    @GetMapping(value={"/login.html", "/register.html", "/demo-start.html", "/demo-player.html"}, produces="text/html;charset=UTF-8")
    public ResponseEntity<byte[]> rootPage(jakarta.servlet.http.HttpServletRequest request) throws IOException {
        return file(request.getRequestURI().substring(1));
    }

    @GetMapping(value="/assets/js/auth.js", produces="application/javascript;charset=UTF-8")
    public ResponseEntity<byte[]> authentication() throws IOException {
        byte[] original = Files.readAllBytes(root.resolve("assets/js/auth.js"));
        byte[] adapter = Files.readAllBytes(root.resolve("assets/js/auth-api.js"));
        var output = new java.io.ByteArrayOutputStream();
        output.write(original);
        output.write('\n');
        output.write(adapter);
        return ResponseEntity.ok().header("Cache-Control", "no-store")
                .header("X-Content-Type-Options", "nosniff").body(output.toByteArray());
    }

    @GetMapping(value={"/customer/{page:.+}", "/staff/{page:.+}", "/admin/{page:.+}"}, produces="text/html;charset=UTF-8")
    public ResponseEntity<byte[]> page(@PathVariable String page, jakarta.servlet.http.HttpServletRequest request) throws IOException {
        String role = request.getRequestURI().split("/")[1];
        String prefix = switch (role) { case "customer" -> "c"; case "staff" -> "s"; default -> "a"; };
        if (!page.matches(prefix + "\\d{2}-[a-z-]+\\.html")) return ResponseEntity.notFound().build();
        return file(role + "/" + page);
    }

    @GetMapping(value="/assets/js/demo.js", produces="application/javascript;charset=UTF-8")
    public ResponseEntity<byte[]> adapterAlias() throws IOException {
        return file("assets/js/api.js");
    }

    @GetMapping(value="/assets/js/{name:.+}", produces="application/javascript;charset=UTF-8")
    public ResponseEntity<byte[]> js(@PathVariable String name) throws IOException {
        if (!java.util.List.of("main.js", "api.js", "customer-api.js", "staff-api.js", "admin-api.js",
                "grid-picker.js", "customer-menu.js", "auth-api.js", "frontend-update.js",
                "zxing-library.min.js", "zxing-browser.min.js").contains(name))
            return ResponseEntity.notFound().build();
        return file("assets/js/" + name);
    }

    @GetMapping(value="/assets/css/{name:.+}", produces="text/css;charset=UTF-8")
    public ResponseEntity<byte[]> css(@PathVariable String name) throws IOException {
        if (!java.util.List.of("common.css", "api.css").contains(name)) return ResponseEntity.notFound().build();
        return file("assets/css/" + name);
    }

    private ResponseEntity<byte[]> file(String relative) throws IOException {
        Path path = root.resolve(relative).normalize();
        if (!path.startsWith(root) || !Files.isRegularFile(path)) return ResponseEntity.notFound().build();
        return ResponseEntity.ok().header("Cache-Control", "no-store")
                .header("X-Content-Type-Options", "nosniff").body(Files.readAllBytes(path));
    }
}
