// Sort by curricular volume, regardless of the order in which files were linked.
function volume(book){
  if(book.kind==='composition')return Infinity
  if(Number.isSafeInteger(book.volume)&&book.volume>0)return book.volume
  const label=/^Book\s+(\d+|[IVXLCDM]+)$/i.exec(book.title)?.[1].toUpperCase()
  if(!label)return Infinity
  if(/^\d+$/.test(label))return Number(label)
  const values={I:1,V:5,X:10,L:50,C:100,D:500,M:1000}
  return [...label].reduce((n,c,i)=>n+values[c]*(values[c]<values[label[i+1]]?-1:1),0)
}
function orderedLibrary(books){
  return Array.from(books).sort((a,b)=>(a.kind==='composition')-(b.kind==='composition')||volume(a)-volume(b)||a.title.localeCompare(b.title,undefined,{numeric:true}))
}

// Preserve live phase, book and history references used by the player and calendar.
// Only the confirmed reset transaction can advance this generation.
function clearPractice(state){
  for(const db of Object.values(state.books)){
    db.time={}
    db.days=[]
    for(const part of Object.values(db.parts??{})){
      for(const phase of part.phases){
        phase.complete=false
        phase.seconds=0
      }
    }
  }
  state.history.sessions=[]
  state.resetGeneration=(state.resetGeneration??0)+1
}
const currentSnapshot=(incoming,current)=>(incoming.resetGeneration??0)===(current.resetGeneration??0)
// If the same unchanged PDF was already linked as reading-only, adopt its
// former digest-based entry once. A different edition never inherits a map.
function adoptSource(book,state){
  const {id,sha256:old}=book
  if(old===id)return
  if(state.books?.[old]&&!state.books[id]){
    state.books[id]=state.books[old]
    delete state.books[old]
    for(const row of state.history?.sessions??[])if(row.book===old)row.book=id
  }
  if(state.selected===old)state.selected=id
}
module.exports={orderedLibrary,clearPractice,currentSnapshot,adoptSource}
