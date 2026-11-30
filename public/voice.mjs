export const messages = {
  'en-IN': {
    start: 'Tell me what happened during an everyday activity.',
    saved: 'Saved privately. Would you like to share this with the therapy team?',
    shared: 'Shared with your therapy team.',
    unclear: 'I may have missed a detail. Check what I heard. You can repeat just that part or edit it.',
  },
  'kn-IN': {
    start: 'ದಿನನಿತ್ಯದ ಚಟುವಟಿಕೆಯಲ್ಲಿ ಏನಾಯಿತು ಎಂದು ಹೇಳಿ.',
    saved: 'ಖಾಸಗಿಯಾಗಿ ಉಳಿಸಲಾಗಿದೆ. ಚಿಕಿತ್ಸಾ ತಂಡದೊಂದಿಗೆ ಹಂಚಿಕೊಳ್ಳಬೇಕೇ?',
    shared: 'ಚಿಕಿತ್ಸಾ ತಂಡದೊಂದಿಗೆ ಹಂಚಿಕೊಳ್ಳಲಾಗಿದೆ.',
    unclear: 'ಒಂದು ವಿವರ ತಪ್ಪಿರಬಹುದು. ದಯವಿಟ್ಟು ಪರಿಶೀಲಿಸಿ ಅಥವಾ ಮತ್ತೆ ಹೇಳಿ.',
  },
  'ta-IN': {
    start: 'அன்றாடச் செயலின்போது என்ன நடந்தது என்று சொல்லுங்கள்.',
    saved: 'தனிப்பட்ட குறிப்பாகச் சேமித்தேன். சிகிச்சைக் குழுவுடன் பகிர வேண்டுமா?',
    shared: 'சிகிச்சைக் குழுவுடன் பகிரப்பட்டது.',
    unclear: 'ஒரு விவரம் விடுபட்டிருக்கலாம். சரிபாருங்கள் அல்லது மீண்டும் சொல்லுங்கள்.',
  },
};

export function speak(text, language, done = () => {}) {
  if (!window.speechSynthesis) {
    done();
    return;
  }
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = language;
  utterance.rate = 0.94;
  let finished = false;
  const finish = () => {
    if (finished) return;
    finished = true;
    clearTimeout(timeout);
    done();
  };
  const timeout = setTimeout(finish, Math.max(3500, text.length * 120));
  utterance.onend = finish;
  utterance.onerror = finish;
  window.speechSynthesis.speak(utterance);
}

export function listen(language, callbacks) {
  const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!Recognition) {
    callbacks.error('This browser does not offer live transcription. Try the sample or type instead.');
    return null;
  }
  const recognition = new Recognition();
  recognition.lang = language;
  recognition.continuous = true;
  recognition.interimResults = false;
  let phrases = [];
  let failed = false;
  let uncertain = false;
  let timer;
  recognition.onstart = () => {
    callbacks.listening();
    timer = setTimeout(() => recognition.stop(), 45000);
  };
  recognition.onresult = event => {
    phrases = Array.from(event.results, result => result[0].transcript.trim());
    uncertain = Array.from(event.results).some(result => result[0].confidence > 0 && result[0].confidence < 0.55);
  };
  recognition.onerror = event => {
    failed = true;
    const message = {
      'not-allowed': 'Microphone access was blocked. Allow it in your browser or type instead.',
      'audio-capture': 'No microphone was available. Check your device or type instead.',
      'no-speech': 'I did not hear speech. Try again in a quieter spot or type instead.',
      network: 'The browser speech service was unavailable. Try the sample or type instead.',
    }[event.error] || 'Voice capture stopped. You can retry or type instead.';
    callbacks.error(message);
  };
  recognition.onend = () => {
    clearTimeout(timer);
    callbacks.ended();
    if (phrases.length) callbacks.result(phrases.join(' '), uncertain || failed);
    else if (!failed) callbacks.error('I did not hear a complete phrase. Please retry or type instead.');
  };
  try {
    recognition.start();
    return recognition;
  } catch {
    callbacks.error('Voice capture could not start. Try the sample or type instead.');
    return null;
  }
}
