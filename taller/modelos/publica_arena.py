import cv2,numpy as np,os,sys
from compone import comp
from rutas import ARENAS as A, ASSETS as O
for n in (sys.argv[1:] or ('momia','galvano','farol','vesperia','umbra','lobo','tizon')):
    suf='_f' if os.path.exists(A+n+'_plate_f_z.png') else '_p'
    im=comp(n,suf)
    if n=='tizon': # la lumbre de las calabazas y los faroles es ambar, no rosa
        h=im.shape[0]; b,g,r=im[...,0],im[...,1],im[...,2]; m=np.clip((r-.55)/.35,0,1)*np.clip((np.arange(h)[:,None]/h-.555)/.02,0,1); m=m*m*(3-2*m); im[...,0]=b*(1-m*.66); im[...,1]=g*(1-m*.16)
    im=(im*255).astype(np.uint8)
    if suf=='_p': im=cv2.resize(im,(1120,576),interpolation=cv2.INTER_CUBIC)
    cv2.imwrite(O+f'arena_{n}.webp',im,[cv2.IMWRITE_WEBP_QUALITY,84])
    if os.path.exists(A+n+'_env_f.png'): e=cv2.imread(A+n+'_env_f.png')
    else:
        p=cv2.resize(im,(200,103)); e=np.zeros((256,512,3),np.uint8); e[:]=(p.mean((0,1))*.35).astype(np.uint8); e[70:173,156:356]=p; e=cv2.GaussianBlur(e,(0,0),3)
    cv2.imwrite(O+f'env_{n}.webp',e,[cv2.IMWRITE_WEBP_QUALITY,88]); print(n,suf,os.path.getsize(O+f'arena_{n}.webp')//1024,'KB')
