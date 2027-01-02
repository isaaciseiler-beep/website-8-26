const ALBUM_ASSET_ROOT = "https://pub-5f3b061447bb446f9d4529f2affeb05d.r2.dev/albums";
// Newer covers come straight from Spotify, at 640px.
const SPOTIFY_COVER = "https://i.scdn.co/image/ab67616d0000b273";

export type MusicAlbum = {
  album: string;
  artist: string;
  image: string;
  spotifyUrl: string;
};

export const musicAlbums: MusicAlbum[] = [
  {
    album: "gutta child",
    artist: "Gabriel Jacoby",
    image: `${SPOTIFY_COVER}54ac09132568ceff0382bda9`,
    spotifyUrl: "https://open.spotify.com/album/5bGEq0KEtEwQfgpnimNG7c",
  },
  {
    album: "GIRLJUNK MIXTAPE",
    artist: "Doja Cat",
    image: `${SPOTIFY_COVER}ffc52bed163ff61b7f7173db`,
    spotifyUrl: "https://open.spotify.com/album/7GPdsqrWGj2mVC5BOBxspd",
  },
  {
    album: "Basement, floored",
    artist: "Isaia Huron",
    image: `${SPOTIFY_COVER}b053f2a01df767a1c4970cd3`,
    spotifyUrl: "https://open.spotify.com/album/6PMueMlzMEU5NNncatJKP9",
  },
  {
    album: "Blue Boy",
    artist: "Arno Sacco",
    image: `${SPOTIFY_COVER}2d8875a08966594c621bc2b9`,
    spotifyUrl: "https://open.spotify.com/album/1VL9Pg0yiM1K69k3uETV9D",
  },
  {
    album: "Gold",
    artist: "Cleo Sol",
    image: `${SPOTIFY_COVER}8128b3a01e0246795dfab1a2`,
    spotifyUrl: "https://open.spotify.com/album/67DWn1tZ245gendegv7Ioz",
  },
  {
    album: "A New Thing",
    artist: "Madison Ryann Ward",
    image: `${SPOTIFY_COVER}7e64b762e2e2fbcbe1ba3ae2`,
    spotifyUrl: "https://open.spotify.com/album/5e2Kuvl2v660idmQZMzXVz",
  },
  {
    album: "linknb",
    artist: "Kelela",
    image: `${ALBUM_ASSET_ROOT}/a1820018607_16.jpg`,
    spotifyUrl: "https://open.spotify.com/album/19mOTRnjuU6KeO0LuWsstc",
  },
  {
    album: "SISTER",
    artist: "Frost Children",
    image: `${ALBUM_ASSET_ROOT}/a2254015998_10.jpg`,
    spotifyUrl: "https://open.spotify.com/album/6U7EWP2htJIkZny2Iv7mHG",
  },
  {
    album: "Club Shy Room 2",
    artist: "Shygirl",
    image: `${ALBUM_ASSET_ROOT}/a3542254706_16.jpg`,
    spotifyUrl: "https://open.spotify.com/album/1wk3qcMvPAOMTw3W75ymSX",
  },
  {
    album: "CORINIAN",
    artist: "TiaCorine",
    image: `${ALBUM_ASSET_ROOT}/ab67616d00001e020017cdb867ce4b7189c2994f.jpg`,
    spotifyUrl: "https://open.spotify.com/album/4qtAux5nQUxDiKr7YE12RW",
  },
  {
    album: "PINE",
    artist: "James Savage",
    image: `${ALBUM_ASSET_ROOT}/ab67616d00001e021e2969a5ecc5b5c2bea3dc95.jpg`,
    spotifyUrl: "https://open.spotify.com/album/7j8j1wcsPnzyzM3ZmS1X2x",
  },
  {
    album: "Mr. Lovebomb",
    artist: "Isaia Huron",
    image: `${ALBUM_ASSET_ROOT}/ab67616d00001e026227c807602f607060761157.jpg`,
    spotifyUrl: "https://open.spotify.com/album/6P5iNEDyHXsLhL781CJFyZ",
  },
  {
    album: "#N/A",
    artist: "Nisennenmondai",
    image: `${ALBUM_ASSET_ROOT}/ab67616d00001e02faa994d8240e3e3b6eff9cc7.jpg`,
    spotifyUrl: "https://open.spotify.com/artist/2CIYOUcrZaUOkhWxrInbdN",
  },
  {
    album: "Detour",
    artist: "Samara Cyn",
    image: `${ALBUM_ASSET_ROOT}/ab67616d0000b2733cf5eeb49e6aeafcb1c793d9.jpg`,
    spotifyUrl: "https://open.spotify.com/artist/4nqQTosM2Mbg7iRjvJU0N0",
  },
  {
    album: "Catch n' Release",
    artist: "Fana Hues",
    image: `${ALBUM_ASSET_ROOT}/ab67616d0000b2735dd3d10965a3618b33a98ae2.jpg`,
    spotifyUrl: "https://open.spotify.com/artist/4yJHrytMK7mqtKsXVGaBNg",
  },
  {
    album: "Algorithm",
    artist: "Lucky Daye",
    image: `${ALBUM_ASSET_ROOT}/ab67616d0000b27370efef42591cd6a949c580ad.jpg`,
    spotifyUrl: "https://open.spotify.com/album/4L587s3QXoaroQTIdDWBiW",
  },
  {
    album: "Forest in the City",
    artist: "UMI",
    image: `${ALBUM_ASSET_ROOT}/ab67616d0000b273a56119f59a42d53aed11496d.jpg`,
    spotifyUrl: "https://open.spotify.com/album/7ijzh3hVmlwWRxuJGPSoeR",
  },
  {
    album: "BACKWARD",
    artist: "Jordan Ward",
    image: `${ALBUM_ASSET_ROOT}/ab67616d0000b273a9fda7658696fa71fe8cb68e.jpg`,
    spotifyUrl: "https://open.spotify.com/album/0zN2naR1Vok73SgqTLS701",
  },
  {
    album: "we owe you an explanation",
    artist: "PARTYOF2, Jadagrace, SWIM",
    image: `${ALBUM_ASSET_ROOT}/ab67616d0000b273af4274ec341a84b8c710207f.jpg`,
    spotifyUrl: "https://open.spotify.com/album/0tGQmsJGYRXLXTEVyWZgM1",
  },
  {
    album: "I'LL FINISH THE LYRICS LATER",
    artist: "Isaia Huron",
    image: `${ALBUM_ASSET_ROOT}/ab67616d0000b273ba3c490139d579198ad7db78.jpg`,
    spotifyUrl: "https://open.spotify.com/album/5HhsawLcSAifZcJGobnKbW",
  },
  {
    album: "PARADIGM",
    artist: "Avara, Deb Fan",
    image: `${ALBUM_ASSET_ROOT}/ab67616d0000b273ea711effc36fea3b15c00889.jpg`,
    spotifyUrl: "https://open.spotify.com/track/6oDWFKFA0XZGCc5fm8te31",
  },
  {
    album: "BARE SUGAR",
    artist: "Ragz Originale",
    image: `${ALBUM_ASSET_ROOT}/ab67616d0000b273efc43877c937ea321b99751e.jpg`,
    spotifyUrl: "https://open.spotify.com/album/1FEv4lzzX2jNBvFpWX8InD",
  },
  {
    album: "NEW BITCH",
    artist: "Cakes da Killa",
    image: `${ALBUM_ASSET_ROOT}/artworks-e6c88b2f-2749-43ee-905f-fc5d9b69efa3-0-t500x500.jpg`,
    spotifyUrl: "https://open.spotify.com/artist/6MoQZOH2KnQrJhVtO9VoXC",
  },
  {
    album: "Break Me In",
    artist: "Joyce Wrice",
    image: `${ALBUM_ASSET_ROOT}/artworks-s6I3lyKGrIXK-0-t500x500.jpg`,
    spotifyUrl: "https://open.spotify.com/album/3qAQ2awAKHXsu0SKTKR0Wg",
  },
  {
    album: "PEYOTE",
    artist: "Ambré",
    image: `${ALBUM_ASSET_ROOT}/images.jpg`,
    spotifyUrl: "https://open.spotify.com/album/5JMp3qoFDPu1rVxh3RRyjl",
  },
];
