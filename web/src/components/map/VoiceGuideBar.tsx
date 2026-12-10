import { useState, type FormEvent } from 'react';

interface VoiceGuideBarProps {
  supported: boolean;
  ttsSupported: boolean;
  listening: boolean;
  speaking: boolean;
  voiceEnabled: boolean;
  interimTranscript: string;
  lastTranscript: string | null;
  statusMessage: string | null;
  hasRoute: boolean;
  onToggleListen: () => void;
  onSpeakRoute: () => void;
  onStopSpeaking: () => void;
  onToggleVoiceEnabled: () => void;
  onSubmitTextCommand: (phrase: string) => void;
}

const EXAMPLE_PHRASES = [
  'Take me to ETF',
  'From Senate to SBMS',
  'Walk me to LT 1',
  '100L Clearance',
] as const;

function MicSvg() {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="9" y="2" width="6" height="12" rx="3" />
      <path d="M5 10a7 7 0 0 0 14 0" />
      <path d="M12 19v3" />
      <path d="M8 22h8" />
    </svg>
  );
}

function SpeakerSvg() {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M11 5 6 9H3v6h3l5 4z" />
      <path d="M15.5 8.5a5 5 0 0 1 0 7" />
      <path d="M18.5 5.5a9 9 0 0 1 0 13" />
    </svg>
  );
}

export default function VoiceGuideBar({
  supported,
  ttsSupported,
  listening,
  speaking,
  voiceEnabled,
  interimTranscript,
  lastTranscript,
  statusMessage,
  hasRoute,
  onToggleListen,
  onSpeakRoute,
  onStopSpeaking,
  onToggleVoiceEnabled,
  onSubmitTextCommand,
}: VoiceGuideBarProps) {
  const [textQuery, setTextQuery] = useState('');

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const cleaned = textQuery.trim();
    if (!cleaned) return;
    onSubmitTextCommand(cleaned);
    setTextQuery('');
  }

  return (
    <section className="voice-bar" aria-label="Voice directions">
      <div className="voice-bar__top">
        <button
          type="button"
          className={`voice-bar__mic${listening ? ' is-listening' : ''}`}
          onClick={onToggleListen}
          disabled={!supported}
          aria-pressed={listening}
        >
          <MicSvg />
          <span>
            {!supported
              ? 'Voice mic unavailable on this browser'
              : listening
                ? 'Listening… Tap to stop'
                : 'Tap & Speak Direction'}
          </span>
        </button>

        {ttsSupported && (
          <div className="voice-bar__controls">
            {hasRoute && (
              <button
                type="button"
                className={`voice-bar__btn${speaking ? ' is-active' : ''}`}
                onClick={speaking ? onStopSpeaking : onSpeakRoute}
              >
                <SpeakerSvg />
                <span>{speaking ? 'Stop Audio' : 'Speak Route'}</span>
              </button>
            )}
            <button
              type="button"
              className={`voice-bar__btn${voiceEnabled ? ' is-active' : ''}`}
              onClick={onToggleVoiceEnabled}
              aria-pressed={voiceEnabled}
            >
              <span>{voiceEnabled ? 'Auto-Voice ON' : 'Auto-Voice OFF'}</span>
            </button>
          </div>
        )}
      </div>

      {listening && (
        <p className="voice-bar__status is-listening" role="status" aria-live="polite">
          {interimTranscript
            ? `Hearing: "${interimTranscript}"`
            : 'Speak now — e.g. "Take me to ETF" or "From Senate to SBMS"'}
        </p>
      )}

      {!listening && (statusMessage || lastTranscript) && (
        <p className="voice-bar__status" role="status" aria-live="polite">
          {statusMessage ?? `Heard: "${lastTranscript}"`}
        </p>
      )}

      {!supported && !statusMessage && (
        <p className="voice-bar__hint">
          Speech-to-text requires microphone support over HTTPS or localhost. Type or tap a request below — audio read-aloud still works.
        </p>
      )}

      <div className="voice-bar__examples" aria-label="Sample voice requests">
        {EXAMPLE_PHRASES.map((phrase) => (
          <button
            key={phrase}
            type="button"
            className="voice-bar__chip"
            onClick={() => onSubmitTextCommand(phrase)}
          >
            &ldquo;{phrase}&rdquo;
          </button>
        ))}
      </div>

      <form className="voice-bar__text-form" onSubmit={handleSubmit}>
        <input
          type="text"
          value={textQuery}
          onChange={(e) => setTextQuery(e.target.value)}
          placeholder='Or type a request, e.g. "From LT 1 to GNS"'
          aria-label="Ask for directions by text or voice phrase"
        />
        <button type="submit" className="voice-bar__submit">
          Go
        </button>
      </form>
    </section>
  );
}
