// Spike S1 (DESKTOP ONLY): checks rustypipe's search, channel listing and stream resolution on macOS.
// This is NOT the on-device result the issue asks for. It only tells us whether the library works at all today.
use rustypipe::{client::RustyPipe, model::VideoItem};

#[tokio::main]
async fn main() {
    let rp = RustyPipe::new();

    let res = rp.query().search::<VideoItem, _>("hanuman chalisa").await;
    let first = match res {
        Ok(r) => {
            println!("(a) search OK: {} items", r.items.items.len());
            r.items.items.into_iter().next()
        }
        Err(e) => { println!("(a) search FAILED: {e}"); None }
    };
    let Some(first) = first else { return };
    println!("    first: {} [{}]", first.name, first.id);

    if let Some(ch) = &first.channel {
        match rp.query().channel_videos(&ch.id).await {
            Ok(c) => println!("(b) channel_videos OK: {} has {} items", c.name, c.content.items.len()),
            Err(e) => println!("(b) channel_videos FAILED: {e}"),
        }
    }

    match rp.query().player(&first.id).await {
        Ok(p) => {
            println!("(c) player OK: muxed={} video_only={} audio={}", p.video_streams.len(), p.video_only_streams.len(), p.audio_streams.len());
            for v in p.video_streams.iter().take(3) {
                println!("    muxed itag={} {}x{} mime={}", v.itag, v.width, v.height, v.mime);
            }
        }
        Err(e) => println!("(c) player FAILED: {e}"),
    }

    // Survey: how many of the first 10 results have a muxed (audio+video) stream?
    if let Ok(r) = rp.query().search::<VideoItem, _>("hanuman chalisa").await {
        for v in r.items.items.iter().take(10) {
            match rp.query().player(&v.id).await {
                Ok(p) => println!("survey [{}] muxed={} video_only={} audio={}", v.id, p.video_streams.len(), p.video_only_streams.len(), p.audio_streams.len()),
                Err(e) => println!("survey [{}] player FAILED: {e}", v.id),
            }
        }
    }
}
