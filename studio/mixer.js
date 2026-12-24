export function defaultMixer(){
  return {melody:74,click:45,voice:80,timbre:'Woodblock',muted:{melody:false,click:false,voice:false}}
}

// The old format embedded mixer values in every phase. Read the last active
// one once, before loading or switching books, then remove all stale copies.
export function migrateMixer(library){
  const defaults=defaultMixer()
  const books=Object.values(library.books)
  if(!library.mixer){
    const active=library.books[library.selected]
    const part=active?.parts?.[active.id]??books.flatMap(b=>Object.values(b.parts||{}))[0]
    const source=part?.phases?.[part.phase]||{}
    library.mixer={...defaults,muted:{...defaults.muted,...source.muted}}
    for(const key of ['melody','click','voice','timbre'])library.mixer[key]=source[key]??defaults[key]
  }
  for(const book of books)for(const part of Object.values(book.parts||{})){
    for(const phase of part.phases)for(const key of Object.keys(defaults))delete phase[key]
  }
  return library.mixer
}

