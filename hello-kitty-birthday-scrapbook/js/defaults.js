/* ==========================================================================
   Default Customizable Scrapbook Content & Sample Memories
   ========================================================================== */
(function (root) {
  "use strict";

  const HK = (root.HKScrapbook = root.HKScrapbook || {});

  function getDefaultBirthdayIso() {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    d.setHours(0, 0, 0, 0);
    const pad = (n) => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T00:00`;
  }

  function createDefaults() {
    const Art = HK.Art;

    return {
      config: {
        recipientName: "Sweetheart",
        heroTitle: "HAPPY BIRTHDAY, MY FAVORITE PERSON! 🎀",
        heroMessage:
          "Welcome to our dreamy pink scrapbook—filled with all our favorite photos, videos, sweet music, and heartfelt love notes made just for you!",
        birthdayDate: getDefaultBirthdayIso(),
        forceCelebration: false,
        cursorSparkles: false,
        floatingAmbient: false,
        photoLayout: "polaroid",
        letterGreeting: "My Sweetest Favorite Person,",
        letterBody:
          "Happy Birthday to the one who makes every ordinary day feel like a soft pink fairytale! 🎀\n\nThank you for every laugh, every cozy memory, every silly adventure, and every quiet moment we have shared. You bring so much warmth, sparkle, and kindness into this world.\n\nUse this little digital scrapbook to relive our favorite snapshots, watch our special clips, listen to our soundtrack, and add even more magical memories together!",
        letterSignature: "Forever yours, With endless love & pink bows 💕",
      },

      photoAlbums: [
        { id: "album_dates", name: "Cute Dates 💕" },
        { id: "album_sweet", name: "Sweet Moments 🍓" },
        { id: "album_adventures", name: "Our Adventures ✨" },
      ],

      photos: [
        {
          id: "sample_photo_1",
          caption: "Strawberry Picnic Afternoon",
          date: "Sample Memory",
          description:
            "Click 'Upload Photos' above to add your own pictures—or click Edit on this card to swap it with a real photo and change stickers!",
          albumId: "album_dates",
          sticker: "strawberry",
          frame: "classic",
          dataUri: Art.buildArtCardDataUri("picnic"),
          isSample: true,
        },
        {
          id: "sample_photo_2",
          caption: "Starlight Wishes Together",
          date: "Sample Memory",
          description:
            "Every star in the pink sky reminds me how lucky I am to celebrate another year with you.",
          albumId: "album_sweet",
          sticker: "sparkle",
          frame: "dream",
          dataUri: Art.buildArtCardDataUri("starlight"),
          isSample: true,
        },
        {
          id: "sample_photo_3",
          caption: "Cherry Blossom Stroll",
          date: "Sample Memory",
          description:
            "Soft petals, warm hands, and endless giggles—let's fill this whole board with our real photos!",
          albumId: "album_adventures",
          sticker: "flower",
          frame: "gingham",
          dataUri: Art.buildArtCardDataUri("sakura"),
          isSample: true,
        },
        {
          id: "sample_photo_4",
          caption: "Kawaii Birthday Tea Party",
          date: "Sample Memory",
          description:
            "Try switching between Polaroid, Grid, Pinterest Masonry, and Scrapbook Collage views above!",
          albumId: "album_sweet",
          sticker: "bow",
          frame: "lace",
          dataUri: Art.buildArtCardDataUri("teaparty"),
          isSample: true,
        },
      ],

      videoCategories: [
        { id: "vcat_wishes", name: "Birthday Wishes 🎂" },
        { id: "vcat_adventures", name: "Our Adventures 🌸" },
        { id: "vcat_edits", name: "Cute Edits ✨" },
      ],

      videos: [
        {
          id: "sample_video_1",
          title: "Pink Kitty Birthday Reel 🎀",
          caption: "Tap play to watch our animated greeting—or upload your own videos!",
          description:
            "This built-in animated birthday reel shows our Pink Cinema player in action. Upload MP4/MOV/WebM videos from your device or link any YouTube video to build your real collection!",
          categoryId: "vcat_wishes",
          date: "Today 🎂",
          theme: "rose",
          sourceType: "canvas-reel",
          externalUrl: "",
          youtubeId: "",
          thumbDataUri: Art.buildVideoThumbDataUri(
            "Pink Kitty Birthday Reel",
            "Click Play or Upload Your Own Video 🎬"
          ),
          isSample: true,
        },
      ],

      tracks: [],

      notes: [
        {
          id: "note_1",
          title: "Why You're My Favorite 🎀",
          body: "Your smile instantly turns any rainy afternoon into a pastel pink dreamland. Never stop shining!",
          paper: "blush",
          sticker: "bow",
          author: "Forever Your Fan 💕",
        },
        {
          id: "note_2",
          title: "Birthday Promise 🌸",
          body: "Here is to a million more coffee dates, late-night talks, cute photos, and unforgettable birthdays together.",
          paper: "cream",
          sticker: "cherry",
          author: "With All My Heart 🍒",
        },
        {
          id: "note_3",
          title: "100% Pure Sunshine ✨",
          body: "Thank you for being kind, funny, thoughtful, and the cutest person on this whole planet.",
          paper: "gingham",
          sticker: "kitty",
          author: "Always & Forever 🐱",
        },
        {
          id: "note_4",
          title: "Make A Big Wish! 🍓",
          body: "You can add, edit, or pin as many sweet love notes as you want right here on this board!",
          paper: "lavender",
          sticker: "strawberry",
          author: "Your Scrapbook 💌",
        },
      ],

      places: [
        {
          id: "place_1",
          name: "Where We First Met ☕",
          date: "Special Day",
          tag: "☕ First Meet",
          memory: "The very first place our story started—tap Edit to add your own spot and photo!",
          dataUri: Art.buildArtCardDataUri("picnic"),
        },
        {
          id: "place_2",
          name: "Our Favorite Hangout 🌸",
          date: "Always",
          tag: "🌸 Favorite Spot",
          memory: "Every walk, laugh, and late-night talk here is a memory I will always keep.",
          dataUri: Art.buildArtCardDataUri("sakura"),
        },
      ],
    };
  }

  HK.Defaults = {
    createDefaults,
  };
})(window);
