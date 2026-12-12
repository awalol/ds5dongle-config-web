import { GitBranch } from "lucide-react";
import { useTranslation } from "react-i18next";

export function AppFooter() {
  const { t } = useTranslation();

  return (
    <footer className="app-footer" aria-label="Page footer">
      <span>{t("footer.title")}</span>
      <a className="footer-link" href="https://github.com/awalol/DS5Dongle" target="_blank" rel="noopener noreferrer">
        <GitBranch size={16} />
        github.com/awalol/DS5Dongle
      </a>
    </footer>
  );
}
