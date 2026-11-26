import fs from "fs/promises"
export const FILE_PATH = new URL("../data/url.json", import.meta.url)
export async function readUrls(){
try{
    const data = await fs.readFile(FILE_PATH, 'utf-8')

    if(!data || data.trim().length == 0){
        return []
    }

    return JSON.parse(data)

}catch(err){

    if(err.code == 'ENOENT')return []
    throw err
}

}

export async function writeUrls(urls){
    const jsonstring = JSON.stringify(urls, null, 2)

    await fs.writeFile(FILE_PATH, jsonstring, "utf-8")
}