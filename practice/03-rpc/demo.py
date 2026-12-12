from concurrent.futures import ThreadPoolExecutor
from time import sleep
import grpc
import books_pb2 as msg
import books_pb2_grpc as rpc

class Catalog(rpc.CatalogServicer):
    def Get(self,request,context):
        if request.id=='slow':
            sleep(.25)
        if request.id not in {'01','slow'}:
            context.abort(grpc.StatusCode.NOT_FOUND,'book missing')
        return msg.Book(id=request.id,title='Web',available=0)

    def Watch(self,request,context):
        current=self.Get(request,context)
        for left in (0,2,1):
            if not context.is_active():return
            yield msg.Book(id=current.id,title=current.title,available=left)

def expect_error(call,code):
    try:call()
    except grpc.RpcError as ex:
        assert ex.code()==code
        print(ex.code().name)
    else:raise AssertionError('error expected')

if __name__=='__main__':
    minimal=msg.Book(id='01',title='Web')
    print('wire',minimal.SerializeToString().hex())
    assert not minimal.HasField('available')
    minimal.available=0
    assert msg.Book.FromString(minimal.SerializeToString()).HasField('available')
    with ThreadPoolExecutor(max_workers=3) as pool:
        service=grpc.server(pool)
        rpc.add_CatalogServicer_to_server(Catalog(),service)
        port=service.add_insecure_port('127.0.0.1:0')
        service.start()
        try:
            with grpc.insecure_channel('127.0.0.1:'+str(port)) as ch:
                grpc.channel_ready_future(ch).result(timeout=6)
                stub=rpc.CatalogStub(ch)
                req=msg.Lookup(id='01')
                result=stub.Get(req,timeout=2)
                print('found',result.title,result.available)
                assert result.available==0 and result.HasField('available')
                history=[b.available for b in stub.Watch(req,timeout=2)]
                assert history==[0,2,1]
                print('stream',history)
                expect_error(lambda:stub.Get(msg.Lookup(id='gone'),timeout=2),grpc.StatusCode.NOT_FOUND)
                expect_error(lambda:stub.Get(msg.Lookup(id='slow'),timeout=.04),grpc.StatusCode.DEADLINE_EXCEEDED)
        finally:
            service.stop(0).wait()
