"use client";
import { PixelAvatar } from "@/components/PixelAvatar";
import { AVATARS, JERSEY_COLORS, type AvatarId, type Profile } from "@/src/shared/protocol";

export const AVATAR_LOOK: Record<AvatarId, { emoji: string; label: string; skin: string; hair: string }> = {
  hooper: { emoji: "😎", label: "Hooper", skin: "#8d5524", hair: "#1b1b1b" },
  baller: { emoji: "😤", label: "Baller", skin: "#c68642", hair: "#3b2219" },
  captain: { emoji: "🧢", label: "Captain", skin: "#e0ac69", hair: "#6a4e42" },
  rook: { emoji: "😁", label: "Rook", skin: "#f1c27d", hair: "#b55239" },
  vet: { emoji: "🧔", label: "Vet", skin: "#5c3a21", hair: "#7a7a7a" },
  sniper: { emoji: "🎯", label: "Sniper", skin: "#ffdbac", hair: "#e8c35a" },
  big: { emoji: "💪", label: "Big", skin: "#a0662f", hair: "#111111" },
  spark: { emoji: "⚡", label: "Spark", skin: "#d49a6a", hair: "#2d1a5a" },
};

export function ProfileEditor({ value, onChange }: { value: Profile; onChange: (p: Profile) => void }) {
  return (
    <div className="card" style={{ display: "grid", gap: 14 }}>
      <div>
        <label className="label" htmlFor="nick">Nickname</label>
        <input
          id="nick"
          className="field"
          value={value.nickname}
          maxLength={14}
          autoComplete="nickname"
          placeholder="What do they call you?"
          onChange={(e) => onChange({ ...value, nickname: e.target.value })}
        />
      </div>
      <div className="row" style={{ alignItems: "flex-start" }}>
        <div style={{ flex: 1 }}>
          <span className="label">Jersey color</span>
          <div className="swatches" role="group" aria-label="Jersey color">
            {JERSEY_COLORS.map((c) => (
              <button
                key={c}
                type="button"
                className="swatch"
                style={{ background: c }}
                aria-label={`Color ${c}`}
                aria-pressed={value.jerseyColor === c}
                onClick={() => onChange({ ...value, jerseyColor: c })}
              />
            ))}
          </div>
        </div>
        <div style={{ width: 86 }}>
          <label className="label" htmlFor="num">Number</label>
          <input
            id="num"
            className="field"
            inputMode="numeric"
            value={String(value.jerseyNumber)}
            onChange={(e) => {
              const n = Number(e.target.value.replace(/\D/g, "").slice(0, 2) || 0);
              onChange({ ...value, jerseyNumber: n });
            }}
          />
        </div>
      </div>
      <div>
        <span className="label">Avatar</span>
        <div className="avatars" role="group" aria-label="Avatar">
          {AVATARS.map((a) => (
            <button key={a} type="button" className="avatar-btn" aria-pressed={value.avatar === a} onClick={() => onChange({ ...value, avatar: a })}>
              <PixelAvatar avatar={a} jersey={value.jerseyColor} number={value.jerseyNumber} crop="bust" scale={2} expr={value.avatar === a ? "happy" : "neutral"} />
              {AVATAR_LOOK[a].label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
