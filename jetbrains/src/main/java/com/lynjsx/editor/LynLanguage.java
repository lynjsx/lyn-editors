package com.lynjsx.editor;

import java.io.BufferedReader;
import java.io.IOException;
import java.io.InputStreamReader;
import java.io.UncheckedIOException;
import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.Objects;

/** One line of lyn-languages.tsv: a language, its command, and where a project has its own copy of that command. */
public record LynLanguage(String id, String name, String extension, String command, List<String> projectCommands) {
    public static final List<LynLanguage> ALL = read();

    public static LynLanguage of(String id) {
        return ALL.stream().filter(l -> l.id.equals(id)).findFirst().orElseThrow();
    }

    public static LynLanguage ofExtension(String extension) {
        return ALL.stream().filter(l -> l.extension.equals(extension)).findFirst().orElse(null);
    }

    private static List<LynLanguage> read() {
        var in = Objects.requireNonNull(LynLanguage.class.getResourceAsStream("/lyn-languages.tsv"));
        try (var lines = new BufferedReader(new InputStreamReader(in, StandardCharsets.UTF_8))) {
            return lines.lines().filter(s -> !s.isBlank()).map(s -> s.split("\t"))
                .map(f -> new LynLanguage(f[0], f[1], f[2], f[3], List.of(f[4].split(",")))).toList();
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
    }
}
