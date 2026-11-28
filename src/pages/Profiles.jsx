import { useState } from "react";
import { navigate } from "../lib/router";
import { AVATARS } from "../state/avatars";
import { useAppState } from "../state/useAppState";
import ProfileAvatar from "../components/ProfileAvatar";

const Profiles = () => {
  const { profiles, selectProfile, addProfile, updateProfile, removeProfile, canAddProfile } = useAppState();
  const [managing, setManaging] = useState(false);

  const choose = (id) => {
    selectProfile(id);
    navigate("/");
  };

  return (
    <main className="min-h-screen flex flex-col items-center justify-center px-4 py-16 text-center">
      <span className="nf-logo text-4xl sm:text-5xl absolute top-6 left-4 sm:left-12">MOVIEFLIX</span>
      <h1 className="text-3xl sm:text-5xl font-medium mb-10 pw-rise">{managing ? "Manage Profiles" : "Who's watching?"}</h1>
      <div className="flex flex-wrap justify-center gap-6 sm:gap-8 mb-12 max-w-4xl">
        {profiles.map((p) => (
          <div key={p.id} className="w-28 sm:w-36 group">
            {managing ? (
              <>
                <button
                  onClick={() => updateProfile(p.id, { avatar: (p.avatar + 1) % AVATARS.length })}
                  className="relative block mx-auto"
                  title="Change avatar"
                >
                  <ProfileAvatar profile={p} size="w-28 h-28 sm:w-36 sm:h-36 text-6xl" className="opacity-70" />
                  <span className="absolute inset-0 flex items-center justify-center text-sm font-semibold">✎ Change</span>
                </button>
                <input
                  value={p.name}
                  maxLength={16}
                  onChange={(e) => updateProfile(p.id, { name: e.target.value })}
                  onBlur={(e) => !e.target.value.trim() && updateProfile(p.id, { name: "Profile" })}
                  aria-label="Profile name"
                  className="input input-sm nf-input w-full mt-3 text-center"
                />
                {profiles.length > 1 && (
                  <button onClick={() => removeProfile(p.id)} className="text-xs text-gray-400 hover:text-[#e50914] mt-2">
                    Delete
                  </button>
                )}
              </>
            ) : (
              <button onClick={() => choose(p.id)} className="block w-full">
                <ProfileAvatar
                  profile={p}
                  size="w-28 h-28 sm:w-36 sm:h-36 text-6xl"
                  className="mx-auto group-hover:ring-4 ring-white transition"
                />
                <p className="mt-3 text-gray-400 group-hover:text-white">{p.name}</p>
              </button>
            )}
          </div>
        ))}
        {canAddProfile && (
          <button onClick={addProfile} className="w-28 sm:w-36 group" aria-label="Add profile">
            <span className="flex items-center justify-center w-28 h-28 sm:w-36 sm:h-36 mx-auto rounded-md bg-[#2a2a2a] text-6xl text-gray-400 group-hover:bg-white group-hover:text-black transition">
              +
            </span>
            <p className="mt-3 text-gray-400 group-hover:text-white">Add Profile</p>
          </button>
        )}
      </div>
      <button
        onClick={() => setManaging(!managing)}
        className={`btn ${managing ? "nf-btn-red" : "nf-btn-ghost"} px-8`}
      >
        {managing ? "Done" : "Manage Profiles"}
      </button>
      <p className="text-xs text-gray-500 mt-8">Profiles are stored on this device only (demo) until accounts are connected to a backend.</p>
    </main>
  );
};

export default Profiles;
