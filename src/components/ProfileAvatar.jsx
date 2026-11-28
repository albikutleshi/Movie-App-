import { AVATARS } from "../state/avatars";

const ProfileAvatar = ({ profile, size = "w-9 h-9 text-xl", className = "" }) => {
  const a = AVATARS[profile.avatar % AVATARS.length];
  return (
    <span
      className={`inline-flex items-center justify-center rounded-md bg-gradient-to-br ${a.bg} ${size} ${className}`}
      aria-hidden="true"
    >
      {a.emoji}
    </span>
  );
};

export default ProfileAvatar;
