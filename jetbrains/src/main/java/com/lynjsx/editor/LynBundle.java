package com.lynjsx.editor;

import com.intellij.openapi.application.PathManager;
import com.intellij.openapi.diagnostic.Logger;
import com.intellij.openapi.util.io.FileUtil;
import org.jetbrains.annotations.NotNull;
import org.jetbrains.plugins.textmate.api.TextMateBundleProvider;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.List;

/** The grammars. The IDE reads them from a folder, so they are written to one when their content is new. */
public final class LynBundle implements TextMateBundleProvider {
    @Override
    public @NotNull List<PluginBundle> getBundles() {
        try {
            var files = new ArrayList<String>(List.of("package.json"));
            for (LynLanguage l : LynLanguage.ALL) {
                files.add("syntaxes/" + l.id() + ".tmLanguage.json");
                files.add("snippets/" + l.id() + ".json");
                files.add(l.id() + ".configuration.json");
            }
            Path dir = Path.of(PathManager.getSystemPath(), "lyn", "textmate");
            for (String name : files) {
                Path file = dir.resolve(name);
                try (var in = LynBundle.class.getResourceAsStream("/textmate/lyn/" + name)) {
                    if (in == null) throw new IOException(name + " isn't in the plugin");
                    byte[] text = in.readAllBytes();
                    if (Files.isRegularFile(file) && java.util.Arrays.equals(Files.readAllBytes(file), text)) continue;
                    FileUtil.writeToFile(file.toFile(), text);
                }
            }
            return List.of(new PluginBundle("Lyn", dir));
        } catch (IOException e) {
            Logger.getInstance(LynBundle.class).error("Lyn's grammars can't be written", e);
            return List.of();
        }
    }
}
