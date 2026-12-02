"""Optional local video-to-landmark extractor for the Motion Intelligence API.
Requires OpenCV, MediaPipe Tasks, and a user-supplied Pose Landmarker .task model.
No upload/download or network calls. Coordinates are estimates, not ground truth.
"""
import argparse,json,math,sys
from pathlib import Path

def convert(points, facing=1, dim=3, near='right'):
    """MediaPipe pose world points: x right, y down, z away/toward estimate.
    Use physical left/right consistently; caller chooses which side is near.
    """
    def point(i):
        p=points[i]; v=[facing*float(p.x),-float(p.y),float(p.z)]
        if not all(math.isfinite(x) for x in v): raise ValueError('nonfinite landmark')
        return v[:dim]
    def avg(a,b):return [(x+y)/2 for x,y in zip(point(a),point(b))]
    out={'hip':avg(23,24),'shoulder':avg(11,12)}
    for tag,side in [('n',near),('f','left' if near=='right' else 'right')]:
        k=0 if side=='left' else 1
        for typ,ids in [('a',[11,13,15]),('l',[23,25,27])]:
            for role,i in zip(['root','mid','tip'],ids):out[tag+typ+'.'+role]=point(i+k)
    return out

def extract(source, model, output, facing, near, dim, start, seconds, rate, min_visibility):
    try:
        import cv2
        import mediapipe as mp
        from mediapipe.tasks import python
        from mediapipe.tasks.python import vision
    except ImportError as e:raise RuntimeError('Install optional dependencies: python -m pip install opencv-python mediapipe') from e
    if not Path(model).is_file():raise ValueError('Provide a local Pose Landmarker .task model with --model')
    cap=cv2.VideoCapture(str(source));fps=cap.get(cv2.CAP_PROP_FPS)
    if not cap.isOpened() or not math.isfinite(fps) or fps<=0:raise ValueError('Cannot decode video or determine frame rate')
    stride=max(1,round(fps/rate));actual=fps/stride;first=round(start*fps);stop=first+round(seconds*fps)
    cap.set(cv2.CAP_PROP_POS_FRAMES,first);frames=[];missing=[];timestamps=[];i=first
    opts=vision.PoseLandmarkerOptions(base_options=python.BaseOptions(model_asset_path=str(model)),running_mode=vision.RunningMode.VIDEO,num_poses=1,min_pose_detection_confidence=.5,min_tracking_confidence=.5)
    with vision.PoseLandmarker.create_from_options(opts) as detector:
        while i<stop and len(frames)<1000:
            ok,im=cap.read()
            if not ok:break
            if (i-first)%stride==0:
                stamp=round((i-first)*1000/fps);timestamps.append(stamp)
                im=cv2.cvtColor(im,cv2.COLOR_BGR2RGB);res=detector.detect_for_video(mp.Image(image_format=mp.ImageFormat.SRGB,data=im),stamp)
                p=res.pose_world_landmarks[0] if res.pose_world_landmarks else None
                # Pose world estimates are centered at the hip; cannot recover global translation.
                quality=min((float(getattr(p[k],'visibility',0) or 0) for k in [11,12,13,14,15,16,23,24,25,26,27,28]),default=0) if p else 0
                if p is None or quality<min_visibility:missing.append(len(frames));frames.append(None)
                else:frames.append({'joints':convert(p,facing,dim,near),'visibility':quality})
            i+=1
    cap.release()
    if len(frames)<2 or sum(x is not None for x in frames)<2:raise ValueError('Insufficient reliable poses; use better-framed footage')
    # Keep timing; interpolate only short bounded interior gaps, reject long/edge gaps.
    for t in missing:
        a=t-1;b=t+1
        while a>=0 and frames[a] is None:a-=1
        while b<len(frames) and frames[b] is None:b+=1
        if a<0 or b>=len(frames) or b-a>4:raise ValueError(f'Unreliable landmarks near sample {t}; trim footage or annotate manually')
        u=(t-a)/(b-a);frames[t]={'joints':{k:[x+(y-x)*u for x,y in zip(v,frames[b]['joints'][k])] for k,v in frames[a]['joints'].items()},'interpolated':True}
    result={'schema':1,'fps':actual,'frames':frames,'provenance':{'source':Path(source).name,'method':'MediaPipe Pose Landmarker world-landmark estimates','dimension':dim,'interpolatedSamples':missing,'note':'Hip-centered inferred depth, not calibrated motion capture. No global root displacement. Review occlusions and near/far mapping.'}}
    Path(output).write_text(json.dumps(result,indent=2));return result
if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__);p.add_argument('video');p.add_argument('output');p.add_argument('--model',required=True);p.add_argument('--facing',type=int,choices=[-1,1],default=1);p.add_argument('--near',choices=['left','right'],default='right');p.add_argument('--dimension',type=int,choices=[2,3],default=3);p.add_argument('--start',type=float,default=0);p.add_argument('--seconds',type=float,default=4);p.add_argument('--rate',type=float,default=30);p.add_argument('--min-visibility',type=float,default=.45);a=p.parse_args()
    if not 0<=a.start or not 0<a.seconds<=30 or not 1<=a.rate<=60 or not 0<=a.min_visibility<=1:p.error('invalid time/rate/visibility')
    try:r=extract(a.video,a.model,a.output,a.facing,a.near,a.dimension,a.start,a.seconds,a.rate,a.min_visibility);print(f"Exported {len(r['frames'])} estimated samples")
    except Exception as e:print(str(e),file=sys.stderr);sys.exit(1)
