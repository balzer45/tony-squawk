// Windows helper. The game receives only the selected wheel controls. No keyboard, settings or driver changes.
using System;
using System.Globalization;
using System.Linq;
using System.Runtime.InteropServices;
using System.Threading;
using Windows.Gaming.Input;

unsafe class Rim {
    [DllImport("user32.dll")] static extern IntPtr GetForegroundWindow();
    [DllImport("kernel32.dll")] static extern IntPtr GetModuleHandle(string name);
    [DllImport("dinput8.dll")] static extern int DirectInput8Create(IntPtr module, uint version, ref Guid iid, out IntPtr api, IntPtr outer);
    // DirectInput 8 wide interfaces. Only the steering axis is needed for an output effect.
    delegate int EnumCallback(IntPtr device, IntPtr data);
    delegate int Enumerate(IntPtr self, int type, EnumCallback cb, IntPtr data, int flags);
    delegate int Create(IntPtr self, ref Guid id, out IntPtr device, IntPtr outer);
    delegate int Format(IntPtr self, ref Data format);
    delegate int Cooperate(IntPtr self, IntPtr window, int flags);
    delegate int Simple(IntPtr self);
    delegate int MakeEffect(IntPtr self, ref Guid type, ref Effect effect, out IntPtr handle, IntPtr outer);
    delegate int Update(IntPtr self, ref Effect effect, int flags);
    [StructLayout(LayoutKind.Sequential)] struct Field {public Guid* guid; public int offset,type,flags;}
    [StructLayout(LayoutKind.Sequential)] struct Data {public int size,itemSize,flags,bytes,count; public Field* fields;}
    [StructLayout(LayoutKind.Sequential)] struct Effect {
        public int size,flags,duration,period,gain,trigger,repeat,count;
        public int* axes,direction; public IntPtr envelope; public int bytes; public int* value; public int delay;
    }
    static T Method<T>(IntPtr obj,int slot) where T:class {
        return (T)(object)Marshal.GetDelegateForFunctionPointer(Marshal.ReadIntPtr(Marshal.ReadIntPtr(obj),slot*IntPtr.Size),typeof(T));
    }
    static IntPtr api, device, effect, window;
    static System.Windows.Forms.Form owner;
    static void Free(ref IntPtr p) {if(p!=IntPtr.Zero){Marshal.Release(p);p=IntPtr.Zero;}}
    static void Close() {
        if(effect!=IntPtr.Zero) Method<Simple>(effect,8)(effect); // Stop
        Free(ref effect);
        if(device!=IntPtr.Zero) Method<Simple>(device,8)(device); // Unacquire
        Free(ref device);Free(ref api);
    }
    static int result, product;
    static bool R3(RawGameController d) {
        return d.HardwareVendorId==0x346e && d.HardwareProductId==5 && d.ButtonCount==128 && d.AxisCount==8 && d.SwitchCount==1;
    }
    static bool Ultra(RawGameController d) {
        return d.AxisCount>=3 && d.AxisCount<=8 && d.ButtonCount>=4 && d.ButtonCount<=128 && d.SwitchCount<=1 &&
            System.Text.RegularExpressions.Regex.IsMatch(d.DisplayName??"", @"(?i)\bPXN[\s_-]*V10[\s_-]*Ultra\b");
    }
    static bool Arm() {
        if(effect!=IntPtr.Zero)return true;
        // DirectInput requires a window in this process. Acquire only for a focused game
        // with a recent nonzero request. The effect expires even if this process stalls.
        if(owner==null)owner=new System.Windows.Forms.Form();
        var iid=new Guid("bf798031-483a-4da2-aa99-5d64ed369700");
        if(DirectInput8Create(GetModuleHandle(null),0x800,ref iid,out api,IntPtr.Zero)<0)return false;
        Guid instance=Guid.Empty; int matches=0;
        EnumCallback visit=(p,data)=>{
            if(Marshal.ReadInt32(p,20)==product){matches++;instance=(Guid)Marshal.PtrToStructure(IntPtr.Add(p,4),typeof(Guid));}
            return 1;
        };
        if((result=Method<Enumerate>(api,4)(api,4,visit,IntPtr.Zero,0x101))<0 || matches!=1 ||
           (result=Method<Create>(api,3)(api,ref instance,out device,IntPtr.Zero))<0)return false;
        Guid x=new Guid("a36d02e0-c9f3-11cf-bfc7-444553540000");
        var axis=new Field{guid=&x,type=0x00ffff03,flags=0x100};
        var format=new Data{size=sizeof(Data),itemSize=sizeof(Field),flags=1,bytes=4,count=1,fields=&axis};
        if((result=Method<Format>(device,11)(device,ref format))<0 || (result=Method<Cooperate>(device,13)(device,owner.Handle,9))<0 ||
           (result=Method<Simple>(device,7)(device))<0)return false;
        Guid constant=new Guid("13541c20-8e33-11d0-9ad0-00a0c9a06e35");
        // DirectInput single-axis Cartesian direction is zero. The signed magnitude carries the direction.
        int offset=0,dir=0,value=0;
        var e=new Effect{size=sizeof(Effect),flags=0x12,duration=200000,gain=10000,trigger=-1,count=1,axes=&offset,direction=&dir,bytes=4,value=&value};
        return Method<MakeEffect>(device,18)(device,ref constant,ref e,out effect,IntPtr.Zero)>=0 && effect!=IntPtr.Zero;
    }
    static bool Drive(int value) {
        var e=new Effect{size=sizeof(Effect),bytes=4,value=&value};
        // SetParameters with DIEP_TYPESPECIFICPARAMS | DIEP_START, finite 200 ms lifetime.
        return Method<Update>(effect,6)(effect,ref e,0x20000100)>=0;
    }
    static volatile bool done;
    static volatile int requested,until;
    static void Commands(){
        string line;
        while((line=Console.ReadLine())!=null){
            int v; long stamp; var fields=line.Split(' ');
            long now=DateTimeOffset.UtcNow.ToUnixTimeMilliseconds();
            if(fields.Length!=2 || !long.TryParse(fields[1],out stamp) || stamp<now-150 || stamp>now+20 ||
               !int.TryParse(fields[0],out v)||v < -10000 || v>10000)v=0;
            requested=v; until=unchecked(Environment.TickCount+150);
        }
        done=true;
    }
    static void Main(string[] args){
        Thread.CurrentThread.CurrentCulture=CultureInfo.InvariantCulture;
        window=new IntPtr(long.Parse(args[0]));
        bool check=args.Length>1;
        if(!check)new Thread(Commands){IsBackground=true}.Start();
        bool[] buttons=null; double[] axes=null; GameControllerSwitchPosition[] hats=null;
        RawGameController rim=null; int scan=0,last=0,at=0;string prior="";
        try {
            while(!done) {
                if(scan--<=0){
                    scan=50;
                    var found=RawGameController.RawGameControllers.Where(d=>R3(d)||Ultra(d)).ToArray();
                    rim=found.Length==1?found[0]:null;
                    if(rim!=null) {
                        int id=rim.HardwareVendorId | (rim.HardwareProductId<<16);
                        if(id!=product || buttons==null) {
                            Close();requested=0;last=0;product=id;prior="";
                            buttons=new bool[rim.ButtonCount];axes=new double[rim.AxisCount];hats=new GameControllerSwitchPosition[rim.SwitchCount];
                        }
                    }
                }
                if(rim==null){Close();last=0;if(prior!="")Console.WriteLine("-");prior="";requested=0;scan=0;Thread.Sleep(500);continue;}
                try{rim.GetCurrentReading(buttons,hats,axes);}catch{Close();last=0;rim=null;scan=0;requested=0;continue;}
                int now=Environment.TickCount;
                bool focus=window!=IntPtr.Zero && GetForegroundWindow()==window;
                if(check){bool active=Arm();Console.WriteLine("Wheel readings: "+buttons.Length+" / "+axes.Length+" / "+hats.Length+"  DirectInput effect created: "+active+" "+result.ToString("X")+" zero output accepted: "+(active && Drive(0)));return;}
                if(!focus || unchecked(until-now)<=0){Close();requested=0;last=0;}
                int v=unchecked(until-now)>0?requested:0;
                if(focus && (v!=last || (v!=0 && unchecked(now-at)>=80))){
                    if(v==0){if(effect!=IntPtr.Zero) Method<Simple>(effect,8)(effect);}
                    else if(!Arm() || GetForegroundWindow()!=window || unchecked(until-Environment.TickCount)<=0 || !Drive(v)){Close();Console.WriteLine("!");requested=0;last=0;Thread.Sleep(250);continue;}
                    last=v;at=now;
                }
                string packet=(R3(rim)?"R":"P")+product.ToString("x8")+";"+string.Join(",",axes.Select(a=>Math.Round(a*65535)))+";"+string.Join(",",Enumerable.Range(0,buttons.Length).Where(i=>buttons[i]))+";"+(hats.Length==0?0:(int)hats[0]);
                if(packet!=prior || scan==50){Console.WriteLine(packet);prior=packet;}
                Thread.Sleep(5);
            }
        }finally{Close();}
    }
}
