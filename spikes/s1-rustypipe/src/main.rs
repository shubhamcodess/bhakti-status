// Spike S1/S2 prep (DESKTOP ONLY, macOS): which rustypipe player clients return a muxed stream,
// and can adaptive streams be fetched and muxed into one MP4 (the file WhatsApp needs)?
// Usage: s1-rustypipe survey | s1-rustypipe fetch <video_id> <out_dir>
use rustypipe::{client::{ClientType, RustyPipe}, model::VideoItem};

const CLIENTS: [ClientType; 5] = [ClientType::Desktop, ClientType::Mobile, ClientType::Tv, ClientType::Android, ClientType::Ios];

#[tokio::main]
async fn main() {
    let args: Vec<String> = std::env::args().collect();
    let rp = RustyPipe::new();
    match args.get(1).map(String::as_str) {
        Some("fetch") => fetch(&rp, &args[2], &args[3]).await,
        _ => survey(&rp).await,
    }
}

async fn survey(rp: &RustyPipe) {
    let r = rp.query().search::<VideoItem, _>("hanuman chalisa").await.expect("search");
    println!("search ok: {} items", r.items.items.len());
    for v in r.items.items.iter().take(5) {
        for c in CLIENTS {
            match rp.query().player_from_client(&v.id, c).await {
                Ok(p) => println!("[{}] {:?}: muxed={} video_only={} audio={}", v.id, c, p.video_streams.len(), p.video_only_streams.len(), p.audio_streams.len()),
                Err(e) => println!("[{}] {:?}: FAILED {}", v.id, c, e.to_string().lines().next().unwrap_or("")),
            }
        }
    }
}

async fn fetch(rp: &RustyPipe, id: &str, dir: &str) {
    use rustypipe::param::StreamFilter;
    use rustypipe_downloader::Downloader;
    std::fs::create_dir_all(dir).unwrap();
    let dl = Downloader::builder().rustypipe(rp).client_type(ClientType::Ios).build();
    // Prefer a small file for the spike: <= 360p.
    let filter = StreamFilter::new().video_max_res(360);
    let t = std::time::Instant::now();
    match dl.id(id).stream_filter(filter).to_file(format!("{dir}/out.mp4")).download().await {
        Ok(r) => println!("download+mux OK in {:?}: {:?}", t.elapsed(), r.dest),
        Err(e) => println!("download FAILED: {e}"),
    }
}
