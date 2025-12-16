import React, { useEffect } from 'react';
import { ArrowLeft, Coffee, Heart, Server, Globe } from 'lucide-react';

interface Props {
  onBack: () => void;
}

const Donate: React.FC<Props> = ({ onBack }) => {
  useEffect(() => {
    // Razorpay Embed Script Logic
    const d = document;
    const x = !d.getElementById('razorpay-embed-btn-js');
    if (x) {
      const s = d.createElement('script');
      s.defer = true;
      s.id = 'razorpay-embed-btn-js';
      s.src = 'https://cdn.razorpay.com/static/embed_btn/bundle.js';
      d.body.appendChild(s);
    } else {
      const rzp = (window as any)['__rzp__'];
      if (rzp && rzp.init) {
        rzp.init();
      }
    }
  }, []);

  return (
    <div className="min-h-screen bg-[#fffdf0] text-stone-900 font-sans p-6 md:p-12 pb-32 animate-[fadeIn_0.5s_ease-out]">
      <div className="max-w-3xl mx-auto">
        <button onClick={onBack} className="flex items-center gap-2 text-stone-500 hover:text-stone-900 transition mb-8 group">
          <ArrowLeft size={20} className="group-hover:-translate-x-1 transition-transform" /> Back to Home
        </button>

        <div className="bg-white/80 backdrop-blur-sm p-8 md:p-12 rounded-3xl shadow-xl border border-stone-100 relative overflow-hidden">

          {/* Background Decoration */}
          <div className="absolute top-0 right-0 -mt-10 -mr-10 w-40 h-40 bg-yellow-100 rounded-full blur-3xl opacity-50 pointer-events-none"></div>

          <div className="w-16 h-16 bg-gradient-to-br from-yellow-400 to-orange-500 rounded-2xl flex items-center justify-center text-white mb-6 shadow-lg shadow-orange-500/20">
            <Heart size={32} fill="currentColor" />
          </div>

          <h1 className="text-4xl font-serif font-bold mb-4">Support Book Maniac</h1>
          <p className="text-xl text-stone-500 mb-8 font-serif italic">Help us keep the servers running and the voices speaking.</p>

          <div className="space-y-8 text-stone-700 leading-relaxed">
            <section>
              <h2 className="text-xl font-bold text-stone-900 mb-3 flex items-center gap-2">
                <Globe size={20} className="text-blue-500" /> Why Donate?
              </h2>
              <p>
                Book Maniac is a labor of love dedicated to making literature accessible to everyone through high-quality text-to-speech technology.
                We believe that reading shouldn't be limited by eye strain, dyslexia, or busy schedules.
              </p>
            </section>

            <section>
              <h2 className="text-xl font-bold text-stone-900 mb-3 flex items-center gap-2">
                <Server size={20} className="text-stone-500" /> Keeping it Free
              </h2>
              <p>
                We are committed to keeping this tool free and open for everyone. However, maintaining the platform involves costs:
              </p>
              <ul className="list-disc pl-5 mt-4 space-y-2 marker:text-yellow-500">
                <li>Domain and hosting expenses.</li>
                <li>Continuous development to support new file formats.</li>
                <li>Optimizing voice integration for smoother playback.</li>
              </ul>
            </section>

            <section>
              <h2 className="text-xl font-bold text-stone-900 mb-3 flex items-center gap-2">
                <Coffee size={20} className="text-amber-700" /> Support Us
              </h2>
              <p>
                If you enjoy using Book Maniac and it has helped you read more books, please consider supporting us.
                A small donation goes a long way in motivating us to add new features like more voices, library sync, and mobile apps.
              </p>

              <div className="mt-8 flex justify-center">
                <div
                  className="razorpay-embed-btn"
                  data-url="https://pages.razorpay.com/pl_RqkOl2BBGDSZY7/view"
                  data-text="Buy me a coffee"
                  data-color="#528FF0"
                  data-size="large"
                >
                </div>
              </div>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
};
export default Donate;