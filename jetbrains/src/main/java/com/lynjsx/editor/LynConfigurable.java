package com.lynjsx.editor;

import com.intellij.openapi.options.Configurable;
import com.intellij.ui.components.JBLabel;
import com.intellij.ui.components.JBTextField;
import com.intellij.util.ui.FormBuilder;

import javax.swing.JComponent;
import java.util.LinkedHashMap;
import java.util.Map;

/** Settings | Tools | Lyn: where each language's command is. */
public final class LynConfigurable implements Configurable {
    private final Map<String, JBTextField> fields = new LinkedHashMap<>();

    @Override
    public String getDisplayName() {
        return "Lyn";
    }

    @Override
    public JComponent createComponent() {
        var form = FormBuilder.createFormBuilder()
            .addComponent(new JBLabel("Commands. Left empty, the project's own command is used, then the one on the PATH. A change counts from the next start of a server."));
        for (LynLanguage l : LynLanguage.ALL) {
            var field = new JBTextField(40);
            field.getEmptyText().setText(l.projectCommands().get(0));
            fields.put(l.id(), field);
            form.addLabeledComponent(l.name() + " (." + String.join(", .", l.extensions()) + "):", field);
        }
        return form.addComponentFillVertically(new javax.swing.JPanel(), 0).getPanel();
    }

    @Override
    public boolean isModified() {
        return fields.entrySet().stream().anyMatch(e -> !e.getValue().getText().trim().equals(LynSettings.get().path(e.getKey())));
    }

    @Override
    public void apply() {
        fields.forEach((id, field) -> LynSettings.get().setPath(id, field.getText()));
    }

    @Override
    public void reset() {
        fields.forEach((id, field) -> field.setText(LynSettings.get().path(id)));
    }

    @Override
    public void disposeUIResources() {
        fields.clear();
    }
}
