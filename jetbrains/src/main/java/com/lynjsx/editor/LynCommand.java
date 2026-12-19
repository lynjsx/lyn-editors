package com.lynjsx.editor;

import com.intellij.openapi.util.SystemInfo;
import com.intellij.util.EnvironmentUtil;
import org.jetbrains.annotations.Nullable;

import java.io.File;
import java.nio.file.Files;
import java.nio.file.InvalidPathException;
import java.nio.file.Path;
import java.util.List;

/** Finds the command of a language: the one in the settings, the project's own, or the one on the PATH. */
public final class LynCommand {
    private LynCommand() {}

    /** The nearest folder with a lyn.json, from a file upwards. Not above {@code top}. */
    public static @Nullable Path root(@Nullable Path file, @Nullable Path top) {
        for (Path dir = file; dir != null; dir = dir.getParent()) {
            if (Files.isRegularFile(dir.resolve("lyn.json"))) return dir;
            if (dir.equals(top)) return null;
        }
        return null;
    }

    public static @Nullable List<String> find(LynLanguage language, Path root, @Nullable String setting, boolean trusted) {
        if (setting != null && !setting.isBlank()) return run(language, setting.trim());
        if (trusted) {
            for (String own : language.projectCommands()) {
                Path file = root.resolve(own);
                if (SystemInfo.isWindows && Files.isRegularFile(Path.of(file + ".exe"))) return List.of(file + ".exe", "lsp");
                if (Files.isRegularFile(file)) return run(language, file.toString());
            }
        }
        // PHP's command has the same name as Go's, so the one on the PATH may be the wrong one
        if (language.id().equals("lyn")) return null;
        return onPath(language.command(), EnvironmentUtil.getValue("PATH"));
    }

    /** Only whole paths count: a "." on the PATH would mean the project's folder. */
    static @Nullable List<String> onPath(String command, @Nullable String path) {
        if (path == null) return null;
        List<String> names = SystemInfo.isWindows ? List.of(command + ".exe", command + ".cmd", command + ".bat") : List.of(command);
        for (String dir : path.split(File.pathSeparator)) {
            for (String name : names) {
                try {
                    Path file = Path.of(dir, name);
                    if (file.isAbsolute() && Files.isRegularFile(file) && Files.isExecutable(file)) return List.of(file.toString(), "lsp");
                } catch (InvalidPathException ignored) {
                    // A broken entry on the PATH is no reason to stop looking
                }
            }
        }
        return null;
    }

    private static List<String> run(LynLanguage language, String file) {
        return language.id().equals("lyn") ? List.of("php", file, "lsp") : List.of(file, "lsp");
    }
}
