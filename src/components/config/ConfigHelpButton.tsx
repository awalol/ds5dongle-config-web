import { type ReactNode, useId, useState } from "react";
import Dialog from "@mui/material/Dialog";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import IconButton from "@mui/material/IconButton";
import { CircleHelp, X } from "lucide-react";
import { useTranslation } from "react-i18next";

interface ConfigHelpButtonProps {
  title: string;
  content: ReactNode;
}

export function ConfigHelpButton({ title, content }: ConfigHelpButtonProps) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const titleId = useId();
  const label = `${t("config.help.open")}: ${title}`;

  return (
    <>
      <IconButton size="small" aria-label={label} title={label} onClick={() => setOpen(true)}>
        <CircleHelp size={16} />
      </IconButton>
      <Dialog open={open} onClose={() => setOpen(false)} aria-labelledby={titleId}>
        <DialogTitle className="help-dialog-header" id={titleId}>
          {title}
          <IconButton aria-label={t("config.help.close")} onClick={() => setOpen(false)}>
            <X size={20} />
          </IconButton>
        </DialogTitle>
        <DialogContent className="help-dialog-content">
          {typeof content === "string" ? <p>{content}</p> : content}
        </DialogContent>
      </Dialog>
    </>
  );
}
