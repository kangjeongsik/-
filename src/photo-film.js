// Optional source assets. An absent clip leaves the existing poster in place.
const clips=import.meta.glob("./assets/photo-film/{face,palm}-{entry,reveal}.mp4",{query:"?url",import:"default",eager:true});
const posters=import.meta.glob("./assets/photo-film/{face-mirror,palm-grimoire}-poster.webp",{query:"?url",import:"default",eager:true});

export function photoPoster(kind){
  if(kind==="face")return posters["./assets/photo-film/face-mirror-poster.webp"]??null;
  if(kind==="palm")return posters["./assets/photo-film/palm-grimoire-poster.webp"]??null;
  return null;
}

export function photoFilm(kind,phase){
  if(!["face","palm"].includes(kind)||!["entry","reveal"].includes(phase))return null;
  return clips[`./assets/photo-film/${kind}-${phase}.mp4`]??null;
}
