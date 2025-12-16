import React from 'react';
import { ArrowLeft, Shield } from 'lucide-react';

interface Props {
  onBack: () => void;
}

const PrivacyPolicy: React.FC<Props> = ({ onBack }) => {
  return (
    <div className="min-h-screen bg-[#fffdf0] text-stone-900 font-sans p-6 md:p-12">
      <div className="max-w-3xl mx-auto">
        <button onClick={onBack} className="flex items-center gap-2 text-stone-500 hover:text-stone-900 transition mb-8 group">
          <ArrowLeft size={20} className="group-hover:-translate-x-1 transition-transform" /> Back to Home
        </button>

        <div className="bg-white/80 backdrop-blur-sm p-8 md:p-12 rounded-3xl shadow-xl border border-stone-100">
          <div className="w-16 h-16 bg-yellow-100 rounded-2xl flex items-center justify-center text-yellow-600 mb-6">
            <Shield size={32} />
          </div>

          <h1 className="text-4xl font-serif font-bold mb-2">Privacy Policy</h1>
          <p className="text-stone-500 mb-8">Last Updated: December 12, 2025</p>

          <div className="space-y-8 text-stone-700 leading-relaxed">
            <section>
              <h2 className="text-xl font-bold text-stone-900 mb-3">1. Local Processing First</h2>
              <p>
                Book Maniac operates with a "Privacy First" architecture. Unlike other services,
                <strong> we do not upload your documents to the cloud</strong>. All PDF parsing, text extraction,
                and EPUB processing happens locally within your web browser using WebAssembly and JavaScript technologies.
              </p>
            </section>

            <section>
              <h2 className="text-xl font-bold text-stone-900 mb-3">2. Data Collection</h2>
              <p>
                We do not collect personal identification information (PII). We do not track your reading habits,
                upload your library metadata, or sell your data to third parties. Your reading experience is completely private.
              </p>
            </section>

            <section>
              <h2 className="text-xl font-bold text-stone-900 mb-3">3. Local Storage</h2>
              <p>
                To improve your experience, we use your browser's Local Storage to save:
              </p>
              <ul className="list-disc pl-5 mt-2 space-y-1">
                <li>Your reading progress (bookmarks).</li>
                <li>Preferred voice settings (speed, pitch, narrator).</li>
                <li>Visual themes and font sizes.</li>
              </ul>
              <p className="mt-2">This data stays on your device and can be cleared by clearing your browser cache.</p>
            </section>

            <section>
              <h2 className="text-xl font-bold text-stone-900 mb-3">4. Voice Synthesis</h2>
              <p>
                Book Maniac utilizes the Web Speech API provided by your operating system and browser.
                Text-to-speech processing is handled by your device's native synthesis engine.
              </p>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
};
export default PrivacyPolicy;