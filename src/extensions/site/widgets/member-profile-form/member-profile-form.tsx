import { window as wixWindow } from '@wix/site-window';
import { members } from '@wix/members';
import { httpClient } from '@wix/essentials';
import { createDataStore, type DataStore } from './data-store';
import { detectPlan, type PlanType, type PlanConfig } from './plan-detect';
import { resolveMediaUrl } from '../../../shared/media';
import { PROVIDER_PAGE_PATH } from '../../../shared/constants';
import { slugify, providerUrl } from '../../../shared/slug';
import styles from './member-profile-form.module.css';

const CATEGORIES = [
  'Funeral Planning', 'Burial Services', 'Cremation', 'Grief Counseling',
  'Legal / Estate Planning', 'Financial Advising', 'Hospice', 'Palliative Care',
  'Home Health', 'Caregiving', 'Spiritual / Chaplain', 'Celebration of Life',
  'End-of-Life Doula', 'Advance Care Planning', 'Legacy / Memory Keeping',
  'Other',
];

const MAX_PHOTO_BYTES = 5 * 1024 * 1024;

class MemberProfileForm extends HTMLElement {
  static get observedAttributes() {
    return [];
  }

  private store: DataStore | null = null;
  private memberId: string | null = null;
  private existingItemId: string | null = null;
  private savedSlug: string | null = null;
  private slugTouched = false;
  private planConfig: PlanConfig = { planType: 'none', descriptionLabel: 'Description / Bio', wordLimit: 300, imageLabel: 'Image URL' };

  constructor() {
    super();
  }

  async connectedCallback() {
    const viewMode = await wixWindow.viewMode();
    this.store = createDataStore(viewMode === 'Editor');

    if (viewMode === 'Editor') {
      this.renderEditorPlaceholder();
      return;
    }

    try {
      const response = await members.getCurrentMember();
      this.memberId = response.member?._id ?? null;
      console.log('[Member Profile] Member ID:', this.memberId);
    } catch (e: any) {
      console.log('[Member Profile] getCurrentMember failed:', e.details?.applicationError?.code || e.message);
    }

    if (!this.memberId) {
      console.log('[Member Profile] No member ID, showing blank form');
      this.renderForm(null);
      return;
    }

    this.planConfig = await detectPlan();

    if (this.planConfig.planType === 'none') {
      console.log('[Member Profile] No subscription, prompting purchase');
      this.renderNoSubscription();
      return;
    }

    try {
      const result = await this.store.queryByMemberId(this.memberId);
      console.log('[Member Profile] Existing profile:', result.items.length > 0 ? 'found' : 'none');
      if (result.items.length > 0) {
        const item = result.items[0];
        this.existingItemId = item._id;
        this.renderForm(item);
      } else {
        this.renderForm(null);
      }
    } catch {
      console.log('[Member Profile] Query failed, showing blank form');
      this.renderForm(null);
    }
  }

  attributeChangedCallback() {}

  renderEditorPlaceholder() {
    this.innerHTML = `
      <div style="padding:40px;border:2px dashed #ccc;border-radius:8px;text-align:center;color:#999;font-family:sans-serif;">
        <h3 style="margin:0 0 8px;">Member Profile Form</h3>
        <p style="margin:0;font-size:14px;">Members will fill out their profile here on the live site.</p>
      </div>
    `;
  }

  renderNoSubscription() {
    this.innerHTML = `
      <div class="${styles.root}" style="text-align:center;padding:3rem 1rem;">
        <h2 class="${styles.heading}">Membership Required</h2>
        <p style="color:#6b7280;font-size:0.9375rem;line-height:1.6;max-width:400px;margin:0 auto;">
          Please purchase a membership plan to create your directory profile.
        </p>
      </div>
    `;
  }

  renderForm(data: any | null) {
    const isEdit = !!data;
    const p = this.planConfig;
    const isOrg = p.planType === 'organization';
    const isBiz = p.planType === 'business';

    const selectedCategories = data?.categories ? data.categories.split(',').map((c: string) => c.trim()) : [];

    const categoriesHtml = CATEGORIES.map(cat => `
      <label class="${styles.checkboxLabel}">
        <input type="checkbox" name="categories" value="${this.esc(cat)}" ${selectedCategories.includes(cat) ? 'checked' : ''} />
        ${this.esc(cat)}
      </label>
    `).join('');

    const existingSlug = (data?.profileSlug || '').trim();
    const suggestedSlug = existingSlug || slugify(data?.organizationName || [data?.name, data?.lastName].filter(Boolean).join(' '));
    this.slugTouched = !!existingSlug;
    this.savedSlug = existingSlug || null;

    const photoValue = this.rawPhotoValue(data?.photo);
    const photoUrl = resolveMediaUrl(data?.photo);

    this.innerHTML = `
      <div class="${styles.root}">
        <h2 class="${styles.heading}">${isEdit ? 'Edit Your Profile' : 'Create Your Profile'}</h2>
        <form id="member-form" class="${styles.form}">
          <fieldset class="${styles.fieldset}">
            <legend class="${styles.legend}">Contact Information</legend>

            ${isOrg || isBiz ? `
            <label class="${styles.label}">
              Organization Name <span class="${styles.required}">*</span>
              <input type="text" name="organizationName" value="${this.esc(data?.organizationName || '')}" required class="${styles.input}" placeholder="Your organization or business name" />
            </label>
            ` : `
            <label class="${styles.label}">
              Organization Name
              <input type="text" name="organizationName" value="${this.esc(data?.organizationName || '')}" class="${styles.input}" placeholder="Optional for individual plans" />
            </label>
            `}

            <label class="${styles.label}">
              Contact First Name <span class="${styles.required}">*</span>
              <input type="text" name="name" value="${this.esc(data?.name || '')}" required class="${styles.input}" />
            </label>

            <label class="${styles.label}">
              Contact Last Name <span class="${styles.required}">*</span>
              <input type="text" name="lastName" value="${this.esc(data?.lastName || '')}" required class="${styles.input}" />
            </label>

            <label class="${styles.label}">
              Pronouns
              <input type="text" name="pronouns" value="${this.esc(data?.pronouns || '')}" class="${styles.input}" placeholder="e.g. she/her, he/him, they/them" />
            </label>

            <label class="${styles.label}">
              Email <span class="${styles.required}">*</span>
              <input type="email" name="email" value="${this.esc(data?.email || '')}" required class="${styles.input}" />
            </label>

            <label class="${styles.label}">
              Phone
              <input type="tel" name="phone" value="${this.esc(data?.phone || '')}" class="${styles.input}" />
            </label>

            <label class="${styles.label}">
              Address
              <input type="text" name="address" value="${this.esc(data?.address || '')}" class="${styles.input}" placeholder="Street, City, State" />
            </label>
          </fieldset>

          <fieldset class="${styles.fieldset}">
            <legend class="${styles.legend}">Listing Details</legend>

            <div class="${styles.fieldGroup}">
              <label class="${styles.label}">
                Categories (up to 4)
              </label>
              <div class="${styles.checkboxGroup}">
                ${categoriesHtml}
              </div>
            </div>

            <label class="${styles.label}">
              Listing Title <span class="${styles.required}">*</span>
              <input type="text" name="listingTitle" value="${this.esc(data?.listingTitle || '')}" required class="${styles.input}" placeholder="Your headline for the directory" />
            </label>

            <label class="${styles.label}">
              Profile URL <span class="${styles.required}">*</span>
              <span class="${styles.slugField}">
                <span class="${styles.slugPrefix}">${PROVIDER_PAGE_PATH}/</span>
                <input type="text" name="profileSlug" value="${this.esc(suggestedSlug)}" required class="${styles.input} ${styles.slugInput}" placeholder="your-name" pattern="[a-z0-9]+(?:-[a-z0-9]+)*" />
              </span>
              <span class="${styles.hint}">This is the address of your public profile page. Use lowercase letters, numbers, and hyphens.</span>
            </label>

            <div class="${styles.fieldGroup}">
              <label class="${styles.label}">
                ${this.esc(p.descriptionLabel)} (max ${p.wordLimit} words)
                <textarea name="bio" rows="4" class="${styles.textarea}">${this.esc(data?.bio || '')}</textarea>
                <span id="bio-word-count" class="${styles.wordCount}">0 / ${p.wordLimit} words</span>
              </label>
              <div class="${styles.bioHint}">
                This text appears on your public profile exactly as written here, line breaks included.
              </div>
              <div class="${styles.bioPreview}">
                <span class="${styles.bioPreviewLabel}">Preview</span>
                <p id="bio-preview" class="${styles.bioPreviewText}"></p>
              </div>
            </div>

            <label class="${styles.label}">
              Website
              <input type="url" name="website" value="${this.esc(data?.website || '')}" class="${styles.input}" placeholder="https://example.com" />
            </label>

            <label class="${styles.label}">
              Facebook
              <input type="url" name="facebook" value="${this.esc(data?.facebook || '')}" class="${styles.input}" placeholder="https://facebook.com/your-page" />
            </label>

            <label class="${styles.label}">
              Instagram
              <input type="url" name="instagram" value="${this.esc(data?.instagram || '')}" class="${styles.input}" placeholder="https://instagram.com/your-profile" />
            </label>

            <label class="${styles.label}">
              LinkedIn
              <input type="url" name="linkedin" value="${this.esc(data?.linkedin || '')}" class="${styles.input}" placeholder="https://linkedin.com/in/your-profile" />
            </label>

            <div class="${styles.fieldGroup}">
              <label class="${styles.label}">
                ${this.esc(p.imageLabel)}
                <input type="file" name="photoFile" accept="image/jpeg,image/png,image/webp,image/gif,image/avif" class="${styles.fileInput}" />
                <span class="${styles.hint}">
                  For best results, use a square image (1:1 aspect ratio), at least 400 × 400 px, with your ${this.esc(p.imageLabel.toLowerCase())} centered. JPG, PNG, WebP, GIF or AVIF, up to 5 MB.
                </span>
                <input type="hidden" name="photo" value="${this.esc(photoValue)}" />
              </label>
              <div class="${styles.photoPreview}">
                <img id="photo-preview" class="${styles.photoPreviewImg}" src="${photoUrl ? this.esc(photoUrl) : ''}" alt="Photo preview" ${photoUrl ? '' : 'hidden'} />
                <div id="photo-placeholder" class="${styles.photoPreviewPlaceholder}" ${photoUrl ? 'hidden' : ''}>No photo uploaded yet</div>
              </div>
            </div>
          </fieldset>

          <button type="submit" class="${styles.button}">${isEdit ? 'Update Profile' : 'Submit Profile'}</button>
        </form>
        <div id="form-message" class="${styles.message}"></div>
        <div id="saved-actions" class="${styles.savedActions}" ${this.savedSlug ? '' : 'hidden'}>
          <a id="provider-page-link" href="${this.savedSlug ? this.esc(providerUrl(this.savedSlug)) : '#'}" target="_blank" rel="noopener" class="${styles.providerLink}">
            View your public profile →
          </a>
        </div>
      </div>
    `;

    this.querySelector('#member-form')!.addEventListener('submit', (e) => this.handleSubmit(e));
    this.attachFieldListeners();
  }

  attachFieldListeners() {
    const bioField = this.querySelector('textarea[name="bio"]') as HTMLTextAreaElement | null;
    if (bioField) {
      bioField.addEventListener('input', () => this.updateBioState());
      this.updateBioState();
    }

    const slugField = this.querySelector('input[name="profileSlug"]') as HTMLInputElement | null;
    if (slugField) {
      slugField.addEventListener('input', () => {
        this.slugTouched = true;
      });
      slugField.addEventListener('blur', () => {
        slugField.value = slugify(slugField.value);
      });
    }

    const identityFields = ['organizationName', 'name', 'lastName'];
    for (const fieldName of identityFields) {
      const field = this.querySelector(`input[name="${fieldName}"]`) as HTMLInputElement | null;
      field?.addEventListener('input', () => this.syncSlugFromIdentity());
    }

    const fileField = this.querySelector('input[name="photoFile"]') as HTMLInputElement | null;
    fileField?.addEventListener('change', () => this.updatePhotoPreview(fileField));
  }

  syncSlugFromIdentity() {
    if (this.slugTouched) return;

    const org = (this.querySelector('input[name="organizationName"]') as HTMLInputElement | null)?.value || '';
    const first = (this.querySelector('input[name="name"]') as HTMLInputElement | null)?.value || '';
    const last = (this.querySelector('input[name="lastName"]') as HTMLInputElement | null)?.value || '';

    const source = org.trim() || `${first} ${last}`.trim();
    const slugField = this.querySelector('input[name="profileSlug"]') as HTMLInputElement | null;
    if (slugField) {
      slugField.value = slugify(source);
    }
  }

  updateBioState() {
    const bioField = this.querySelector('textarea[name="bio"]') as HTMLTextAreaElement | null;
    const countEl = this.querySelector('#bio-word-count') as HTMLElement | null;
    const previewEl = this.querySelector('#bio-preview') as HTMLElement | null;
    if (!bioField) return;

    const limit = this.planConfig.wordLimit;
    const text = bioField.value.trim();
    const count = text ? text.split(/\s+/).length : 0;
    const overLimit = count > limit;

    if (countEl) {
      countEl.textContent = `${count} / ${limit} words`;
      countEl.classList.toggle(styles.wordCountOver, overLimit);
    }

    bioField.setCustomValidity(overLimit ? `Please shorten your bio to ${limit} words or fewer.` : '');

    if (previewEl) {
      if (!text) {
        previewEl.textContent = 'Your bio will appear here.';
        previewEl.classList.add(styles.bioPreviewEmpty);
      } else {
        previewEl.textContent = overLimit ? `${this.limitWords(text, limit)}…` : text;
        previewEl.classList.remove(styles.bioPreviewEmpty);
      }
    }
  }

  updatePhotoPreview(fileField: HTMLInputElement) {
    const file = fileField.files?.[0];
    if (!file) return;

    if (file.size > MAX_PHOTO_BYTES) {
      this.showMessage('That image is too large. The maximum size is 5 MB.', 'error');
      fileField.value = '';
      return;
    }

    const img = this.querySelector('#photo-preview') as HTMLImageElement | null;
    const placeholder = this.querySelector('#photo-placeholder') as HTMLElement | null;
    if (img) {
      img.src = URL.createObjectURL(file);
      img.hidden = false;
    }
    if (placeholder) {
      placeholder.hidden = true;
    }
  }

  async handleSubmit(event: Event) {
    event.preventDefault();
    const form = event.target as HTMLFormElement;
    const formData = new FormData(form);
    const submitBtn = form.querySelector('button')!;

    const categories = formData.getAll('categories') as string[];

    const rawSlug = (formData.get('profileSlug') as string || '').trim();
    const slugSource = rawSlug || [formData.get('organizationName'), formData.get('name'), formData.get('lastName')]
      .filter(Boolean)
      .join(' ') || 'member';

    let photo = (formData.get('photo') as string || '').trim();
    const photoFile = formData.get('photoFile');

    submitBtn.disabled = true;
    submitBtn.textContent = 'Saving...';

    try {
      if (photoFile instanceof File && photoFile.size > 0) {
        submitBtn.textContent = 'Uploading photo...';
        photo = await this.uploadPhoto(photoFile);
        submitBtn.textContent = 'Saving...';
      }

      const profileSlug = await this.uniqueSlug(slugify(slugSource));
      const slugField = this.querySelector('input[name="profileSlug"]') as HTMLInputElement | null;
      if (slugField) slugField.value = profileSlug;

      const profileData: Record<string, any> = {
        memberId: this.memberId,
        planType: this.planConfig.planType,
        published: true,
        profileSlug,
        organizationName: (formData.get('organizationName') as string).trim(),
        name: (formData.get('name') as string).trim(),
        lastName: (formData.get('lastName') as string).trim(),
        pronouns: (formData.get('pronouns') as string).trim(),
        email: (formData.get('email') as string).trim().toLowerCase(),
        phone: (formData.get('phone') as string).trim(),
        address: (formData.get('address') as string).trim(),
        categories: categories.join(', '),
        listingTitle: (formData.get('listingTitle') as string).trim(),
        bio: this.limitWords((formData.get('bio') as string).trim(), this.planConfig.wordLimit),
        website: (formData.get('website') as string).trim(),
        facebook: (formData.get('facebook') as string).trim(),
        instagram: (formData.get('instagram') as string).trim(),
        linkedin: (formData.get('linkedin') as string).trim(),
        photo,
      };

      let saved: any;
      const wasEdit = !!this.existingItemId;
      if (this.existingItemId) {
        saved = await this.store!.update(this.existingItemId, profileData);
      } else {
        saved = await this.store!.insert({
          ...profileData,
          joinDate: new Date().toISOString().split('T')[0],
        });
      }

      if (!this.existingItemId && saved?._id) {
        this.existingItemId = saved._id;
      }

      // Keep the form in sync so re-submitting doesn't lose the uploaded photo
      // or attempt a second insert.
      const photoInput = this.querySelector('input[name="photo"]') as HTMLInputElement | null;
      if (photoInput) photoInput.value = photo;
      const fileField = this.querySelector('input[name="photoFile"]') as HTMLInputElement | null;
      if (fileField) fileField.value = '';

      this.savedSlug = profileSlug;
      this.showProviderLink(profileSlug);
      this.showMessage(wasEdit ? 'Profile updated!' : 'Profile created!', 'success');
      submitBtn.textContent = wasEdit ? 'Update Profile' : 'Submitted';
      submitBtn.disabled = false;
    } catch (error) {
      console.error('Failed to save profile:', error);
      const message = error instanceof Error ? error.message : String(error);
      this.showMessage('Failed to save profile: ' + message, 'error');
      submitBtn.textContent = 'Submit Profile';
      submitBtn.disabled = false;
    }
  }

  async uniqueSlug(base: string): Promise<string> {
    const root = base || slugify(this.memberId || '') || 'member';
    let candidate = root;

    for (let attempt = 2; attempt < 50; attempt++) {
      const result = await this.store!.queryBySlug(candidate, this.existingItemId ?? undefined);
      if (result.items.length === 0) return candidate;
      candidate = `${root}-${attempt}`;
    }

    return `${root}-${Date.now().toString(36)}`;
  }

  async uploadPhoto(file: File): Promise<string> {
    const baseApiUrl = new URL(import.meta.url).origin;
    const memberId = encodeURIComponent(this.memberId || '');

    // Note: send the file as a raw body. fetchWithAuth forces
    // Content-Type: application/json on POST requests with a body, which
    // breaks multipart FormData uploads.
    const response = await httpClient.fetchWithAuth(
      `${baseApiUrl}/api/upload-photo?memberId=${memberId}`,
      {
        method: 'POST',
        headers: { 'Content-Type': file.type },
        body: file,
      },
    );

    if (!response.ok) {
      const error = await response.json().catch(() => ({} as { error?: string; code?: string; detail?: string }));
      console.error('[Member Profile] Photo upload failed:', response.status, error);
      const parts = [error.error, error.code, error.detail].filter(Boolean);
      throw new Error(parts.join(' — ') || `Photo upload failed (${response.status})`);
    }

    const data = await response.json() as { url?: string };
    if (!data.url) {
      throw new Error('Photo upload failed.');
    }
    return data.url;
  }

  showProviderLink(slug: string) {
    const wrapper = this.querySelector('#saved-actions') as HTMLElement | null;
    const link = this.querySelector('#provider-page-link') as HTMLAnchorElement | null;
    if (wrapper) wrapper.hidden = false;
    if (link) link.href = providerUrl(slug);
  }

  showMessage(text: string, type: 'success' | 'error') {
    const el = this.querySelector('#form-message') as HTMLElement;
    if (el) {
      el.textContent = text;
      el.className = `${styles.message} ${styles[type]}`;
    }
  }

  rawPhotoValue(value: unknown): string {
    if (!value) return '';
    if (typeof value === 'string') return value;
    const obj = value as { url?: string; id?: string };
    return obj.id || obj.url || '';
  }

  limitWords(text: string, limit: number): string {
    const trimmed = text.trim();
    const words = trimmed.split(/\s+/).filter(Boolean);
    if (words.length <= limit) return trimmed;
    return words.slice(0, limit).join(' ');
  }

  esc(str: string): string {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
  }
}

export default MemberProfileForm;
