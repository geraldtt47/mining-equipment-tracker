type UiShotChromeProps = {
  label: string;
  onEnlarge?: () => void;
};

export function UiShotChrome({ label, onEnlarge }: UiShotChromeProps) {
  return (
    <div className="ui-shot-chrome">
      <div className="shot-chrome-dots" aria-hidden="true">
        <span className="ui-dot ui-dot-close" />
        <span className="ui-dot ui-dot-minimize" />
        <span className="ui-dot ui-dot-maximize" />
      </div>
      <span className="shot-chrome-label">{label}</span>
      <button
        type="button"
        className="shot-open"
        onClick={onEnlarge}
      >
        Click to enlarge
      </button>
    </div>
  );
}

type UiShotCaptionProps = {
  title: string;
  body: string;
};

export function UiShotCaption({ title, body }: UiShotCaptionProps) {
  return (
    <figcaption className="ui-shot-caption">
      <strong>{title}</strong>
      <span>{body}</span>
    </figcaption>
  );
}
