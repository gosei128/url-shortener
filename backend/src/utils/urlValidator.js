export function isValidUrl(url){
    try{
        const parseUrl = new URL(url)
        return parseUrl.protocol === "https:"
    }catch(e){
        return false
    }
}