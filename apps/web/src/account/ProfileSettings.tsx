import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import { ImagePlus, Trash2, Upload } from 'lucide-react';

import { ApiError, type ApiUser } from '../api/client';
import { useAuth } from '../auth/AuthContext';

type Props = {
  user: ApiUser;
  onPhotoUrlChange: (url: string | null) => void;
};

type PhotoResponse = {
  photoUrl: string;
  cleanupPending: boolean;
};

const acceptedTypes = new Set(['image/jpeg', 'image/png', 'image/webp']);
const maxPhotoBytes = 5 * 1024 * 1024;

export default function ProfileSettings({ user, onPhotoUrlChange }: Props) {
  const { request, updateProfile } = useAuth();
  const [name, setName] = useState(user.name);
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    setName(user.name);
  }, [user.name]);

  useEffect(() => {
    let active = true;
    void request<{ photoUrl: string | null }>('/account/profile-photo')
      .then((result) => {
        if (!active) return;
        setPhotoUrl(result.photoUrl);
        onPhotoUrlChange(result.photoUrl);
      })
      .catch(() => {
        if (active) {
          setError('Profile photo storage is unavailable. Try again later.');
        }
      });
    return () => {
      active = false;
    };
  }, [request, onPhotoUrlChange]);

  useEffect(
    () => () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    },
    [previewUrl],
  );

  const selectPhoto = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    setError('');
    setMessage('');
    if (!file) return;
    if (!acceptedTypes.has(file.type)) {
      setError('Choose a JPEG, PNG, or WebP image.');
      return;
    }
    if (file.size > maxPhotoBytes) {
      setError('Profile images must be 5 MB or smaller.');
      return;
    }
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl(URL.createObjectURL(file));
    setSelectedFile(file);
  };

  const saveName = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setError('');
    setMessage('');
    try {
      await updateProfile(name);
      setMessage('Profile updated.');
    } catch {
      setError('Profile changes could not be saved.');
    } finally {
      setBusy(false);
    }
  };

  const uploadPhoto = async () => {
    if (!selectedFile) return;
    setBusy(true);
    setError('');
    setMessage('');
    try {
      const body = new FormData();
      body.append('file', selectedFile);
      const result = await request<PhotoResponse>(
        '/account/profile-photo',
        { method: 'POST', body },
      );
      setPhotoUrl(result.photoUrl);
      onPhotoUrlChange(result.photoUrl);
      setSelectedFile(null);
      setPreviewUrl(null);
      setMessage(
        result.cleanupPending
          ? 'Profile photo updated. Previous image cleanup is pending.'
          : 'Profile photo updated.',
      );
    } catch (caught) {
      setError(
        caught instanceof ApiError && caught.status === 413
          ? 'Profile images must be 5 MB or smaller.'
          : 'Profile photo could not be uploaded. Try again later.',
      );
    } finally {
      setBusy(false);
    }
  };

  const removePhoto = async () => {
    setBusy(true);
    setError('');
    setMessage('');
    try {
      const result = await request<{ cleanupPending: boolean }>(
        '/account/profile-photo',
        { method: 'DELETE' },
      );
      if (previewUrl) URL.revokeObjectURL(previewUrl);
      setPreviewUrl(null);
      setSelectedFile(null);
      setPhotoUrl(null);
      onPhotoUrlChange(null);
      setMessage(
        result.cleanupPending
          ? 'Profile photo removed. Storage cleanup is pending.'
          : 'Profile photo removed.',
      );
    } catch {
      setError('Profile photo could not be removed. Try again later.');
    } finally {
      setBusy(false);
    }
  };

  const visiblePhoto = previewUrl ?? photoUrl;

  return (
    <section className="panel settingsSection">
      <h2>Profile</h2>
      <div className="profileCard">
        <div className="profileAvatar profilePhotoAvatar">
          {visiblePhoto ? (
            <img src={visiblePhoto} alt="Profile" />
          ) : (
            user.name.charAt(0).toUpperCase()
          )}
        </div>
        <div>
          <h2>{user.name}</h2>
          <p>{user.email}</p>
        </div>
      </div>
      <label className="profilePhotoSelect">
        <ImagePlus size={16} />
        <span>{selectedFile ? selectedFile.name : 'Choose a profile photo'}</span>
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={selectPhoto}
          disabled={busy}
        />
      </label>
      <p className="profilePhotoHint">JPEG, PNG, or WebP · Up to 5 MB</p>
      {selectedFile && (
        <div className="profilePhotoActions">
          <button
            className="primaryButton"
            type="button"
            disabled={busy}
            onClick={() => void uploadPhoto()}
          >
            <Upload size={15} /> {busy ? 'Uploading…' : 'Save photo'}
          </button>
          <button
            className="secondaryButton"
            type="button"
            disabled={busy}
            onClick={() => {
              if (previewUrl) URL.revokeObjectURL(previewUrl);
              setPreviewUrl(null);
              setSelectedFile(null);
            }}
          >
            Cancel
          </button>
        </div>
      )}
      {photoUrl && !selectedFile && (
        <button
          className="secondaryButton profilePhotoRemove"
          type="button"
          disabled={busy}
          onClick={() => void removePhoto()}
        >
          <Trash2 size={15} /> Remove photo
        </button>
      )}
      <form className="profileNameForm" onSubmit={(event) => void saveName(event)}>
        <label className="fieldLabel">
          DISPLAY NAME
          <input
            value={name}
            onChange={(event) => setName(event.target.value)}
            minLength={2}
            maxLength={80}
            required
          />
        </label>
        <button className="primaryButton" type="submit" disabled={busy}>
          {busy ? 'Saving…' : 'Update profile'}
        </button>
      </form>
      {error && <div className="authError" role="alert">{error}</div>}
      {message && <div className="authMessage" role="status">{message}</div>}
    </section>
  );
}
