import React from 'react';
import { getLanguage } from '../i18n';

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    const isEn = getLanguage() === 'en';
    return {
      hasError: true,
      errorMessage:
        error.message || (isEn ? 'An unexpected error occurred.' : 'خطای غیرمنتظره رخ داد.'),
    };
  }

  render() {
    if (this.state.hasError) {
      const isEn = getLanguage() === 'en';
      let friendlyMessage = isEn
        ? 'An error occurred while communicating with the server. Please reload the page.'
        : 'خطایی در ارتباط با سرور رخ داد. لطفاً صفحه را بازنشانی کنید.';
      if (this.state.errorMessage.includes('Quota exceeded')) {
        friendlyMessage = isEn
          ? 'The daily database quota has been temporarily reached. Please try again tomorrow.'
          : 'سهمیه روزانه پایگاه داده موقتاً به پایان رسیده است. فردا دوباره تلاش کنید.';
      } else if (this.state.errorMessage.includes('Missing or insufficient permissions')) {
        friendlyMessage = isEn
          ? 'Access to this leaderboard section could not be verified. Please sign in again.'
          : 'دسترسی به این بخش از جدول رتبه‌بندی تایید نشد. لطفاً دوباره وارد حساب خود شوید.';
      }

      return (
        <div
          dir={isEn ? 'ltr' : 'rtl'}
          className="flex min-h-screen flex-col items-center justify-center bg-[#0f081d] px-6 text-center text-[#f5ebd6]"
        >
          <div className="max-w-md rounded-2xl border border-[#d9a441]/40 bg-[#1a1030] p-6 shadow-2xl">
            <h2 className="mb-2 text-lg font-extrabold text-[#f6d98a]">
              {isEn ? 'Game System Error' : 'اختلال در سیستم بازی'}
            </h2>
            <p className="mb-5 text-sm leading-relaxed text-[#e2d4b7]">
              {friendlyMessage}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="rounded-lg bg-[#d9a441] px-5 py-2 text-sm font-bold text-[#170e28] transition-colors hover:bg-[#eab956]"
            >
              {isEn ? 'Reload Page' : 'بازنشانی صفحه'}
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
