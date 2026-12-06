package hn.vectra.finder

import android.content.ContentValues
import android.content.Context
import android.net.Uri
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import org.json.JSONObject
import org.json.JSONArray
import org.jsoup.Jsoup
import java.net.HttpURLConnection
import java.net.URL
import java.net.URLEncoder
import java.net.URLDecoder
import java.text.SimpleDateFormat
import java.util.*

data class Lead(val email:String,val source:String,val engine:String,val keyword:String,val date:String)
private val engines=listOf("Brave","Tavily","Exa","Serper","Firecrawl")
private val teal=Color(0xFF087E73)
class Store(c:Context):android.database.sqlite.SQLiteOpenHelper(c,"vectra.db",null,1){
 override fun onCreate(d:android.database.sqlite.SQLiteDatabase){d.execSQL("CREATE TABLE leads(email TEXT PRIMARY KEY,source TEXT,engine TEXT,keyword TEXT,date TEXT)")}
 override fun onUpgrade(d:android.database.sqlite.SQLiteDatabase,o:Int,n:Int){}
 fun all():List<Lead>{val a=mutableListOf<Lead>();readableDatabase.rawQuery("SELECT * FROM leads ORDER BY date DESC",null).use{while(it.moveToNext())a.add(Lead(it.getString(0),it.getString(1),it.getString(2),it.getString(3),it.getString(4)))};return a}
 fun add(xs:List<Lead>):Int{var n=0;writableDatabase.beginTransaction();try{xs.forEach{x->val v=ContentValues().apply{put("email",x.email);put("source",x.source);put("engine",x.engine);put("keyword",x.keyword);put("date",x.date)};if(writableDatabase.insertWithOnConflict("leads",null,v,5)>0)n++};writableDatabase.setTransactionSuccessful()}finally{writableDatabase.endTransaction()};return n}
 fun delete(e:String){writableDatabase.delete("leads","email=?",arrayOf(e))}
}
class MainActivity:ComponentActivity(){override fun onCreate(savedInstanceState:Bundle?){super.onCreate(savedInstanceState);val db=Store(this);setContent{App(this,db)}}}

@OptIn(ExperimentalMaterial3Api::class)
@Composable fun App(ctx:Context,db:Store){
 val prefs=ctx.getSharedPreferences("keys",0);val scope= rememberCoroutineScope()
 var tab by remember{mutableIntStateOf(0)};var q by remember{mutableStateOf("")};var country by remember{mutableStateOf("")};var sector by remember{mutableStateOf("")}
 var leads by remember{mutableStateOf(db.all())};var keys by remember{mutableStateOf(engines.associate{it to (prefs.getString(it,"")?:"")})}
 var busy by remember{mutableStateOf(false)};var msg by remember{mutableStateOf("")};var url by remember{mutableStateOf("")}
 val export=rememberLauncherForActivityResult(ActivityResultContracts.CreateDocument("text/csv")){u:Uri?->if(u!=null)ctx.contentResolver.openOutputStream(u)?.bufferedWriter()?.use{w->w.write("Email,Source,Engine,Keyword,Date\r\n");leads.forEach{x->w.write(listOf(x.email,x.source,x.engine,x.keyword,x.date).joinToString(","){ "\"" + it.replace("\"", "\"\"") + "\"" }+"\r\n")}}}
 MaterialTheme(colorScheme=lightColorScheme(primary=teal,background=Color(0xFFF3F5F1),surface=Color.White)){
 Scaffold(containerColor=Color(0xFFF3F5F1),topBar={TopAppBar(title={Column{Text("VECTRA FINDER",fontWeight=FontWeight.Black,letterSpacing=2.sp);Text("PUBLIC BUSINESS CONTACT DISCOVERY",fontSize=9.sp,color=Color.Gray)}})},bottomBar={NavigationBar{NavigationBarItem(tab==0,{tab=0},{Icon(Icons.Default.Search,null)},label={Text("Search")});NavigationBarItem(tab==1,{tab=1},{Icon(Icons.Default.Email,null)},label={Text("Leads "+leads.size)});NavigationBarItem(tab==2,{tab=2},{Icon(Icons.Default.Settings,null)},label={Text("Providers")})}}){p->
 Column(Modifier.padding(p).fillMaxSize().padding(16.dp)){
 Card(colors=CardDefaults.cardColors(containerColor=Color(0xFFE5EEE8))){Column(Modifier.padding(16.dp)){Text("FREE · NO EXPORT PAYWALL",color=teal,fontSize=10.sp,fontWeight=FontWeight.Bold);Text("Find the right people.\nKeep every source.",fontSize=29.sp,fontWeight=FontWeight.Bold,lineHeight=32.sp);Text("Free public web discovery. No API keys required. Local database and free CSV export.",fontSize=12.sp)}}
 Spacer(Modifier.height(12.dp))
 when(tab){
 0->{Text("01 / DISCOVERY",color=teal,fontSize=10.sp,fontWeight=FontWeight.Bold);Text("Build a prospect search",fontSize=22.sp,fontWeight=FontWeight.Bold)
 OutlinedTextField(q,{q=it},label={Text("Keywords / company / product")},modifier=Modifier.fillMaxWidth(),singleLine=true)
 Row{OutlinedTextField(country,{country=it},label={Text("Country")},modifier=Modifier.weight(1f),singleLine=true);Spacer(Modifier.width(6.dp));OutlinedTextField(sector,{sector=it},label={Text("Industry")},modifier=Modifier.weight(1f),singleLine=true)}
 Button(onClick={if(q.isBlank())msg="Enter a keyword" else{busy=true;scope.launch{val res=withContext(Dispatchers.IO){Finder.search(q,country,sector,keys)};val n=db.add(res.first);leads=db.all();msg="Pages: "+res.second+" · New emails: "+n+" · "+res.third.joinToString(" | ");busy=false}}},enabled=!busy,modifier=Modifier.fillMaxWidth()){Text(if(busy)"Searching…" else "SEARCH FREE + CONNECTED ENGINES")}
 if(msg.isNotBlank())Text(msg,fontSize=11.sp,color=teal)
 Text("BROWSER SEARCH FALLBACK",fontSize=10.sp,color=teal,fontWeight=FontWeight.Bold)
 Row {listOf("Google","DuckDuckGo","Mojeek","Brave").forEach{e->TextButton(onClick={val s=URLEncoder.encode("$q $sector $country email contact","UTF-8");val link=when(e){"Google"->"https://www.google.com/search?q=$s";"DuckDuckGo"->"https://html.duckduckgo.com/html/?q=$s";"Mojeek"->"https://www.mojeek.com/search?q=$s";else->"https://search.brave.com/search?q=$s"};ctx.startActivity(android.content.Intent(android.content.Intent.ACTION_VIEW,Uri.parse(link)))}){Text(e,fontSize=10.sp)}}}
 Text("EXTRACT A PUBLIC WEBSITE",fontSize=10.sp,color=teal,fontWeight=FontWeight.Bold)
 OutlinedTextField(url,{url=it},label={Text("HTTPS contact page URL")},modifier=Modifier.fillMaxWidth(),singleLine=true)
 OutlinedButton(onClick={busy=true;scope.launch{try{val xs=withContext(Dispatchers.IO){Finder.extract(url,q)};val n=db.add(xs);leads=db.all();msg="Extracted "+n+" new addresses"}catch(e:Exception){msg=e.message?:"Page extraction failed"};busy=false}},enabled=!busy&&url.startsWith("https://"),modifier=Modifier.fillMaxWidth()){Text("EXTRACT EMAILS")}
 }
 1->{Row(horizontalArrangement=Arrangement.SpaceBetween,modifier=Modifier.fillMaxWidth()){Text("Saved prospects · "+leads.size,fontSize=20.sp,fontWeight=FontWeight.Bold);Button(onClick={export.launch("vectra-leads.csv")},enabled=leads.isNotEmpty()){Icon(Icons.Default.Download,null);Text("CSV")}}
 LazyColumn{items(leads,key={it.email}){x->Card(Modifier.fillMaxWidth().padding(vertical=4.dp)){Row(Modifier.padding(10.dp)){Column(Modifier.weight(1f)){Text(x.email,fontWeight=FontWeight.Bold);Text(x.source,fontSize=10.sp,color=teal);Text(x.engine+" · "+x.keyword,fontSize=9.sp,color=Color.Gray)};IconButton(onClick={db.delete(x.email);leads=db.all()}){Icon(Icons.Default.Delete,null)}}}}}
 }
 else->{Text("Optional search provider API keys",fontSize=21.sp,fontWeight=FontWeight.Bold);Text("Free search runs without keys. Add provider keys only if you already have them; they are stored on this device.",fontSize=11.sp,color=Color.Gray);engines.forEach{e->var v by remember(e){mutableStateOf(keys[e]?: "")};Card(Modifier.fillMaxWidth().padding(vertical=4.dp)){Column(Modifier.padding(10.dp)){Text(e,fontWeight=FontWeight.Bold);OutlinedTextField(v,{v=it;keys=keys+(e to it);prefs.edit().putString(e,it).apply()},modifier=Modifier.fillMaxWidth(),singleLine=true,visualTransformation=PasswordVisualTransformation(),label={Text("API key")})}}}}
 }
 }
 }}
}

object Finder{
 private val rx=Regex("[A-Z0-9.!#$%&'*+/=?^`{|}~-]+@[A-Z0-9](?:[A-Z0-9-]{0,61}[A-Z0-9])?(?:\\.[A-Z0-9](?:[A-Z0-9-]{0,61}[A-Z0-9])?)+",RegexOption.IGNORE_CASE)
 private fun req(u:String,method:String="GET",h:Map<String,String> = emptyMap(),body:String?=null):String{val c=URL(u).openConnection() as HttpURLConnection;c.requestMethod=method;c.connectTimeout=12000;c.readTimeout=16000;c.setRequestProperty("User-Agent","VectraFinder/1.0");h.forEach{(k,v)->c.setRequestProperty(k,v)};if(body!=null){c.doOutput=true;c.setRequestProperty("Content-Type","application/json");c.outputStream.use{it.write(body.toByteArray())}};val code=c.responseCode;val s=if(code in 200..299)c.inputStream else c.errorStream;val t=s?.bufferedReader()?.use{it.readText()}?:"";if(code !in 200..299)throw Exception("HTTP "+code);return t}
 private fun add(text:String,source:String,engine:String,q:String,out:MutableMap<String,Lead>){val host=runCatching{URL(source).host}.getOrNull()?:return;rx.findAll(text).forEach{m->val email=m.value.lowercase();if(!email.endsWith("@example.com")&&!email.endsWith("@wixpress.com"))out.putIfAbsent(email,Lead(email,source,engine,q,SimpleDateFormat("yyyy-MM-dd HH:mm",Locale.US).format(Date())))}}
 private fun freeWebSearch(engine:String,query:String):List<Pair<String,String>> {
  val encoded=URLEncoder.encode(query,"UTF-8")
  val page=when(engine){
   "DuckDuckGo"->req("https://html.duckduckgo.com/html/?q="+encoded)
   "Mojeek"->req("https://www.mojeek.com/search?q="+encoded)
   "Bing"->req("https://www.bing.com/search?q="+encoded)
   else->req("https://search.brave.com/search?q="+encoded)
  }
  val doc=Jsoup.parse(page)
  val links=when(engine){
   "DuckDuckGo"->doc.select("a.result__a")
   "Mojeek"->doc.select("a.ob")
   "Bing"->doc.select("li.b_algo h2 a")
   else->doc.select("a[href]")
  }
  val out=linkedMapOf<String,String>()
  links.forEach{a->
   var u=a.absUrl("href").ifBlank{a.attr("href")}
   if(engine=="DuckDuckGo"&&u.contains("uddg="))u=runCatching{URLDecoder.decode(u.substringAfter("uddg=").substringBefore("&"),"UTF-8")}.getOrDefault(u)
   val host=runCatching{URL(u).host.lowercase()}.getOrNull().orEmpty()
   val excluded=host.isBlank()||host.contains("duckduckgo.com")||host.contains("mojeek.com")||host.contains("bing.com")||host.contains("brave.com")||host.contains("microsoft.com")
   if(!excluded&&u.startsWith("http"))out.putIfAbsent(u,a.parent()?.text()?.take(900).orEmpty().ifBlank{a.text()})
  }
  return out.entries.take(8).map{it.key to it.value}
 }
 fun search(q:String,country:String,sector:String,keys:Map<String,String>):Triple<List<Lead>,Int,List<String>>{
  val query=listOf(q,country,sector,"business email contact").filter{it.isNotBlank()}.joinToString(" ")
  val out=linkedMapOf<String,Lead>();val errs=mutableListOf<String>();var count=0
  // No-key public search engines run first; no subscription or API token required.
  listOf("DuckDuckGo","Mojeek","Bing","Brave Search").forEach{engine->
   try{
    val pairs=freeWebSearch(engine,query);count+=pairs.size
    pairs.forEach{(u,s)->add(s,u,engine,q,out)}
    pairs.take(6).forEach{(u,_)->runCatching{add(Jsoup.connect(u).userAgent("Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/120 Mobile Safari/537.36").timeout(10000).get().text(),u,engine,q,out)}}
    if(pairs.isEmpty())errs.add(engine+": no results returned")
   }catch(ex:Exception){errs.add(engine+": "+(ex.message?:"unavailable").take(65))}
  }
  // Optional API providers are supplementary, never required for a search.
  engines.forEach{e->
   val k=keys[e].orEmpty();if(k.isBlank())return@forEach
   try{
    val pairs: List<Pair<String,String>> = when(e){
     "Brave"->{val j=JSONObject(req("https://api.search.brave.com/res/v1/web/search?q="+URLEncoder.encode(query,"UTF-8")+"&count=8",h=mapOf("X-Subscription-Token" to k)));val a=j.optJSONObject("web")?.optJSONArray("results")?:JSONArray();(0 until a.length()).map{val x=a.getJSONObject(it);x.optString("url") to x.optString("description")}}
     "Tavily"->{val j=JSONObject(req("https://api.tavily.com/search","POST",body=JSONObject().put("api_key",k).put("query",query).put("max_results",8).toString()));val a=j.optJSONArray("results")?:JSONArray();(0 until a.length()).map{val x=a.getJSONObject(it);x.optString("url") to x.optString("content")}}
     "Exa"->{val j=JSONObject(req("https://api.exa.ai/search","POST",mapOf("x-api-key" to k),JSONObject().put("query",query).put("numResults",8).put("contents",JSONObject().put("text",JSONObject().put("maxCharacters",3000))).toString()));val a=j.optJSONArray("results")?:JSONArray();(0 until a.length()).map{val x=a.getJSONObject(it);x.optString("url") to x.optString("text")}}
     "Serper"->{val j=JSONObject(req("https://google.serper.dev/search","POST",mapOf("X-API-KEY" to k),JSONObject().put("q",query).put("num",8).toString()));val a=j.optJSONArray("organic")?:JSONArray();(0 until a.length()).map{val x=a.getJSONObject(it);x.optString("link") to x.optString("snippet")}}
     else->{val j=JSONObject(req("https://api.firecrawl.dev/v2/search","POST",mapOf("Authorization" to "Bearer "+k),JSONObject().put("query",query).put("limit",8).toString()));val a=j.optJSONArray("data")?:JSONArray();(0 until a.length()).map{val x=a.getJSONObject(it);x.optString("url") to x.optString("description")}}
    }
    pairs.forEach{(u,s)->count++;add(s,u,e,q,out)}
    pairs.take(5).forEach{(u,_)->runCatching{add(Jsoup.connect(u).userAgent("VectraFinder/1.0").timeout(9000).get().text(),u,e,q,out)}}
   }catch(ex:Exception){errs.add(e+": "+(ex.message?:"failed").take(65))}
  }
  return Triple(out.values.toList(),count,errs)
 }
 fun extract(u:String,q:String):List<Lead>{val url=URL(u);require(url.protocol=="https"&&url.userInfo==null){"Public HTTPS URL required"};val html=req(u);val text=Jsoup.parse(html).text()+" "+Regex("(?i)mailto:([^ \"'>]+)").findAll(html).joinToString(" "){it.groupValues[1].replace("%40","@")};val out=linkedMapOf<String,Lead>();add(text,u,"manual-url",q,out);return out.values.toList()}
}

// Rebuild trigger: corrected CSV escaping.
